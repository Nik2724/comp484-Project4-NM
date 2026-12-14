const LOCATIONS = [
    {
        // assigned location and region 
        name: "Kurland Lecture Hall",
        bounds: { north: 34.2370, south: 34.2361, east: -118.5276, west: -118.5287 }
    },
    {
        name: "the University Library",
        bounds: { north: 34.2404, south: 34.2396, east: -118.5289, west: -118.5302 }
    },
    {
        name: "Jacaranda Hall",
        bounds: { north: 34.2421, south: 34.2410, east: -118.5277, west: -118.5296 }
    },
    {
        name: "the University Student Union",
        bounds: { north: 34.2406, south: 34.2396, east: -118.5254, west: -118.5268 }
    },
    {
        name: "Sierra Hall",
        bounds: { north: 34.2386, south: 34.2378, east: -118.5304, west: -118.5316 }
    }
];

//center of campus
const CSUN_CENTER = { lat: 34.2392, lng: -118.5285 };
const MAP_ZOOM = 17;

const HIGH_SCORE_KEY = "csunMapQuizHighScore"; //storage for high score

//state of game
let map;
let currentIndex = 0;
let correctCount = 0;
let overlays = [];
let acceptingClicks = false;
let quizOrder = []; 

//timer
let startTime = 0;
let timerId = null;

//map setup
function initMap(){
    map = new google.maps.Map(document.getElementById("map"), {
        center: CSUN_CENTER,
        zoom: MAP_ZOOM,
        gestureHandling: "none",
        draggable: false,
        scrollwheel: false,
        disableDoubleClickZoom: true,
        keyboardShortcuts: false,
        zoomControl: false,
        disableDefaultUI: true,
        clickableIcons: false,
        styles: [
            {featureType: "poi", elementType: "labels", stylers: [{visibility: "off"}]},
            {featureType: "landscape", elementType: "labels", stylers: [{visibility: "off"}]},
            {featureType: "transit", stylers: [{visibility: "off"}]}
        ]
    });
    //listens for user double click
    map.addListener("dblclick", function(event) {
        handleGuess(event.latLng);
    });
    //restart button listener
    document.getElementById("restart-btn").addEventListener("click", startGame);
    showHighScore();
    startGame();
}

function startGame(){
    currentIndex = 0;
    correctCount = 0;
    quizOrder = shuffle(LOCATIONS.slice());

    //Remove old markers
    overlays.forEach(function(shape){
        shape.setMap(null);
    });
    overlays = [];
    document.getElementById("question-list").innerHTML = "";
    document.getElementById("final-score").innerHTML = "";
    document.getElementById("restart-btn").hidden = true;

    startTimer();
    askQuestion();
}

function askQuestion(){
    const location = quizOrder[currentIndex];
    addListItem("Where is "+ location.name + "?", "question");
    acceptingClicks = true;
}

function handleGuess(latLng) {
    if (!acceptingClicks) {
        return;
    }
    acceptingClicks = false;

    const location = quizOrder[currentIndex];
    const area = new google.maps.LatLngBounds(
        { lat: location.bounds.south, lng: location.bounds.west },
        { lat: location.bounds.north, lng: location.bounds.east }
    );
 
    const isCorrect = area.contains(latLng);
 
    // marks where the user clicked
    dropGuessMarker(latLng, isCorrect);
 
    // Shows the correct area in green and wrong in red
    const color = isCorrect ? "#3e9e2f" : "#e00000";
    const rectangle = drawRectangle(location.bounds, color);
    pulseRectangle(rectangle);
 
    if (isCorrect) {
        correctCount++;
        addListItem("Your answer is correct!!", "correct");
    } else {
        addListItem("Sorry wrong location.", "wrong");
        shakeMap();
    }
    //next question or end game
    currentIndex++;
    if (currentIndex < LOCATIONS.length) {
        setTimeout(askQuestion, 600);
    } else {
        endGame();
    }
}

function endGame() {
    const seconds = stopTimer();
    const incorrectCount = LOCATIONS.length - correctCount;
    const finalBox = document.getElementById("final-score");
 
    finalBox.innerHTML =
        correctCount + " Correct, " + incorrectCount + " Incorrect" +
        '<span class="time-line">Finished in ' + seconds.toFixed(1) + " seconds</span>";
 
    if (saveHighScore(correctCount, seconds)) {
        finalBox.innerHTML += '<span class="new-record">New high score!</span>';
    }
        showHighScore();
        document.getElementById("restart-btn").hidden = false;
}
//shuffes the order of the questions
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    return array;
}

// map shapes drawings
 

function drawRectangle(bounds, color) {
    const rectangle = new google.maps.Rectangle({
        strokeColor: color,
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity: 0.35,
        map: map,
        bounds: bounds,
        clickable: false
    });
    overlays.push(rectangle);
    return rectangle;
}
 
// flash rectangle 
function pulseRectangle(rectangle) {
    let flashes = 0;
    const flashTimer = setInterval(function () {
        const bright = flashes % 2 === 0;
        rectangle.setOptions({
            fillOpacity: bright ? 0.7 : 0.15,
            strokeWeight: bright ? 4 : 2
        });
        flashes++;
        if (flashes >= 6) {
            clearInterval(flashTimer);
            rectangle.setOptions({ fillOpacity: 0.35, strokeWeight: 2 });
        }
    }, 150);
}
 
// small dot where the user double clicked
function dropGuessMarker(latLng, isCorrect) {
    const marker = new google.maps.Marker({
        position: latLng,
        map: map,
        clickable: false,
        animation: google.maps.Animation.DROP,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 6,
            fillColor: isCorrect ? "#3e9e2f" : "#e00000",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2
        }
    });
    overlays.push(marker);
}
 
// worng answer feedback 
function shakeMap() {
    const mapDiv = document.getElementById("map");
    mapDiv.classList.remove("shake");
    void mapDiv.offsetWidth;          // restart the CSS animation
    mapDiv.classList.add("shake");
}
 

 
// add line to next question with css 
function addListItem(text, className) {
    const item = document.createElement("li");
    item.textContent = text;
    item.className = className;
    document.getElementById("question-list").appendChild(item);
}
 

function startTimer() {
    clearInterval(timerId);
    startTime = Date.now();
    document.getElementById("timer").textContent = "0.0";
 
    timerId = setInterval(function () {
        const elapsed = (Date.now() - startTime) / 1000;
        document.getElementById("timer").textContent = elapsed.toFixed(1);
    }, 100);
}
 

function stopTimer() {
    clearInterval(timerId);
    const elapsed = (Date.now() - startTime) / 1000;
    document.getElementById("timer").textContent = elapsed.toFixed(1);
    return elapsed;
}
 


function loadHighScore() {
    try {
        return JSON.parse(localStorage.getItem(HIGH_SCORE_KEY));
    } catch (error) {
        return null;
    }
}
 
// saves new high score
function saveHighScore(correct, seconds) {
    const best = loadHighScore();
    const isBetter = !best ||
        correct > best.correct ||
        (correct === best.correct && seconds < best.seconds);
 
    if (isBetter) {
        try {
            localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify({ correct: correct, seconds: seconds }));
        } catch (error) {
            // Storage unavailable: the score just won't be remembered
        }
    }
    return isBetter;
}
 
function showHighScore() {
    const best = loadHighScore();
    document.getElementById("high-score").textContent = best
        ? best.correct + "/" + LOCATIONS.length + " in " + best.seconds.toFixed(1) + "s"
        : "--";
}
 
// makes initMap reachable for the Google Maps callback
window.initMap = initMap;