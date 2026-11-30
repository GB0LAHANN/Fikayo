
import { useState, useEffect } from "react";
import "./App.css";

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function App() {
  // Player names
  const [playerNames, setPlayerNames] = useState({
    X: "",
    O: "",
  });

  const [playersEntered, setPlayersEntered] = useState(false);

  // Game states
  const [board, setBoard] = useState(Array(9).fill(""));
  const [isXTurn, setIsXTurn] = useState(true);

  // Scoreboard
  const [scores, setScores] = useState({
    X: 0,
    O: 0,
    draws: 0,
  });

  // Timer states
  const [selectedTime, setSelectedTime] = useState(2);
  const [customTime, setCustomTime] = useState("");
  const [timeLeft, setTimeLeft] = useState(120);
  const [gameStarted, setGameStarted] = useState(false);

  // Grand winner
  const grandWinner =
    scores.X >= 3 ? "X" :
    scores.O >= 3 ? "O" :
    null;

  // Check for winner
  function calculateWinner(squares) {
    for (let line of winningLines) {
      const [a, b, c] = line;

      if (
        squares[a] &&
        squares[a] === squares[b] &&
        squares[a] === squares[c]
      ) {
        return squares[a];
      }
    }

    return null;
  }

  const winner = calculateWinner(board);

  const isDraw =
    !winner && board.every((square) => square !== "");

  const roundFinished = winner || isDraw || timeLeft === 0;

  // Countdown timer
  useEffect(() => {
    if (
      !gameStarted ||
      winner ||
      isDraw ||
      timeLeft === 0 ||
      grandWinner
    ) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, winner, isDraw, timeLeft, grandWinner]);

  // Stop game when round ends
  useEffect(() => {
    if (roundFinished || grandWinner) {
      setGameStarted(false);
    }
  }, [roundFinished, grandWinner]);

  // Format timer
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const formattedTime =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Select preset time
  function chooseTime(minute) {
    if (playersEntered) return;

    setSelectedTime(minute);
    setCustomTime("");
    setTimeLeft(minute * 60);
  }

  // Set custom time
  function setCustomGameTime() {
    if (playersEntered) return;

    const minutes = Number(customTime);

    if (
      customTime.trim() === "" ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 60
    ) {
      alert("Please enter a whole number between 1 and 60 minutes.");
      return;
    }

    setSelectedTime(minutes);
    setTimeLeft(minutes * 60);
  }

  // Handle player name changes
  function handleNameChange(player, value) {
    setPlayerNames((previous) => ({
      ...previous,
      [player]: value,
    }));
  }

  // Enter player names
  function enterPlayers() {
    if (!playerNames.X.trim() || !playerNames.O.trim()) {
      alert("Please enter both players' names.");
      return;
    }

    setPlayersEntered(true);
  }

  // Handle square clicks
  function handleClick(index) {
    if (
      !playersEntered ||
      grandWinner ||
      board[index] !== "" ||
      winner ||
      isDraw ||
      timeLeft === 0
    ) {
      return;
    }

    setGameStarted(true);

    const newBoard = [...board];

    newBoard[index] = isXTurn ? "X" : "O";

    const newWinner = calculateWinner(newBoard);

    const newDraw =
      !newWinner && newBoard.every((square) => square !== "");

    if (newWinner) {
      setScores((previous) => ({
        ...previous,
        [newWinner]: previous[newWinner] + 1,
      }));
    } else if (newDraw) {
      setScores((previous) => ({
        ...previous,
        draws: previous.draws + 1,
      }));
    }

    setBoard(newBoard);
    setIsXTurn(!isXTurn);
  }

  // Restart current round
  function restartGame() {
    if (grandWinner) return;

    setBoard(Array(9).fill(""));
    setIsXTurn(true);
    setTimeLeft(selectedTime * 60);
    setGameStarted(false);
  }

  // Start next round
  function nextRound() {
    if (grandWinner || !roundFinished) return;

    setBoard(Array(9).fill(""));
    setIsXTurn(true);
    setTimeLeft(selectedTime * 60);
    setGameStarted(false);
  }

  // Reset entire championship
  function resetScores() {
    setScores({
      X: 0,
      O: 0,
      draws: 0,
    });

    setBoard(Array(9).fill(""));
    setIsXTurn(true);
    setTimeLeft(selectedTime * 60);
    setGameStarted(false);
    setPlayersEntered(false);
    setPlayerNames({
      X: "",
      O: "",
    });
  }

  // Main JSX
  return (
    <div className="game">

      <h1>Tic-Tac-Toe</h1>

      {/* Player Names */}
      {!playersEntered && (
        <div className="player-settings">
          <h3>Enter Player Names</h3>

          <input
            type="text"
            placeholder="Enter Player 1 name (X)"
            value={playerNames.X}
            onChange={(e) =>
              handleNameChange("X", e.target.value)
            }
          />

          <input
            type="text"
            placeholder="Enter Player 2 name (O)"
            value={playerNames.O}
            onChange={(e) =>
              handleNameChange("O", e.target.value)
            }
          />

          <button
            className="restart"
            onClick={enterPlayers}
          >
            Enter
          </button>
        </div>
      )}

      {/* Time Settings */}
      <div className="time-settings">
        <h3>Choose Game Time</h3>

        <div className="time-options">
          {[1, 2, 3, 5].map((minute) => (
            <button
              key={minute}
              className={
                selectedTime === minute && !customTime
                  ? "active-time"
                  : ""
              }
              onClick={() => chooseTime(minute)}
              disabled={playersEntered}
            >
              {minute} Min
            </button>
          ))}
        </div>

        <div className="custom-time">
          <input
            type="number"
            min="1"
            max="60"
            placeholder="Custom minutes (1-60)"
            value={customTime}
            onChange={(e) => setCustomTime(e.target.value)}
            disabled={playersEntered}
          />

          <button
            onClick={setCustomGameTime}
            disabled={playersEntered}
          >
            Set Time
          </button>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="scoreboard">
        <p>
          {playerNames.X.trim() || "Player X"}: {scores.X}
        </p>

        <p>Draws: {scores.draws}</p>

        <p>
          {playerNames.O.trim() || "Player O"}: {scores.O}
        </p>

        <h3>First to 3 wins!</h3>
      </div>

      {/* Timer */}
      <div className="timer">
        <h3>Time Left</h3>
        <h2>{formattedTime}</h2>
      </div>

      {/* Game Status */}
      {playersEntered && (
        <h2>
          {grandWinner
            ? `${playerNames[grandWinner]} IS THE GRAND WINNER! 🏆`
            : winner
            ? `${playerNames[winner]} wins this round!`
            : isDraw
            ? "It's a draw!"
            : timeLeft === 0
            ? "Time's up!"
            : `${playerNames[isXTurn ? "X" : "O"]}'s turn`}
        </h2>
      )}

      {/* Game Board */}
      {playersEntered ? (
        <div className="board">
          {board.map((square, index) => {
            const isWinningSquare =
              winner &&
              winningLines.some(
                (line) =>
                  line.includes(index) &&
                  line.every((i) => board[i] === winner)
              );

            return (
              <button
                className={`square ${
                  isWinningSquare ? "winning-square" : ""
                }`}
                key={index}
                onClick={() => handleClick(index)}
                disabled={
                  !!grandWinner ||
                  !!winner ||
                  isDraw ||
                  timeLeft === 0
                }
              >
                {square}
              </button>
            );
          })}
        </div>
      ) : (
        <h3>Enter both names to start playing!</h3>
      )}

      {/* Game Buttons */}
      {playersEntered && (
        <>
          <button
            className="restart"
            onClick={restartGame}
            disabled={!!grandWinner}
          >
            Restart Game
          </button>

          {roundFinished && !grandWinner && (
            <button
              className="restart"
              onClick={nextRound}
            >
              Next Round
            </button>
          )}
        </>
      )}

      <button className="restart" onClick={resetScores}>
        Reset Scores
      </button>

    </div>
  );
}

export default App;
