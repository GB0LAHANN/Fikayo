
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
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

const emptyBoard = Array(9).fill("");

function calculateWinner(squares) {
  for (const line of winningLines) {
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

function App() {
  // Multiplayer states
  const [myPlayer, setMyPlayer] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [gameMode, setGameMode] = useState("lobby");
  const [opponentConnected, setOpponentConnected] = useState(false);

  const socketRef = useRef(null);
  const roundNumberRef = useRef(null);
  const timeUpSentRef = useRef(false);
  const autoJoinAttemptedRef = useRef(false);

  // Game states
  const [board, setBoard] = useState(emptyBoard);
  const [isXTurn, setIsXTurn] = useState(true);

  const [scores, setScores] = useState({
    X: 0,
    O: 0,
    draws: 0,
  });

  // Timer states
  const [selectedTime, setSelectedTime] = useState(2);
  const [timeLeft, setTimeLeft] = useState(120);
  const [gameStarted, setGameStarted] = useState(false);

  // Round states
  const [roundFinished, setRoundFinished] = useState(false);
  const [roundWinner, setRoundWinner] = useState(null);
  const [timeUp, setTimeUp] = useState(false);
  const [duration, setDuration] = useState(120);

  // Derived values
  const winner = calculateWinner(board);

  const isDraw =
    !winner && board.every((square) => square !== "");

  const grandWinner =
    scores.X >= 3 ? "X" : scores.O >= 3 ? "O" : null;

  const opponent =
    myPlayer === "X" ? "O" : "X";

  const isMyTurn =
    myPlayer === "X" ? isXTurn : !isXTurn;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const formattedTime =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Socket connection
  useEffect(() => {
    const socket = io(
      "https://tic-tac-toe-backend-ma0zjw.fly.dev"
    );

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);

      // Check whether the URL contains an invitation room
      const inviteRoom = new URLSearchParams(
        window.location.search
      ).get("room");

      // Automatically join the invitation room
      if (inviteRoom && !autoJoinAttemptedRef.current) {
        autoJoinAttemptedRef.current = true;

        setRoomName(inviteRoom);

        socket.emit("join-room", {
          roomName: inviteRoom,
        });
      }
    });

    socket.on("connect_error", (error) => {
      console.error("Connection error:", error.message);
    });

    // Room created or joined
    socket.on("room-ready", ({ room, player }) => {
      setMyPlayer(player);
      setRoomName(room);
      setGameMode("waiting");
      setOpponentConnected(false);
    });

    // Both players are connected
    socket.on("game-start", ({ duration }) => {
      setGameMode("playing");
      setOpponentConnected(true);

      setDuration(duration);
      setTimeLeft(duration);
      setGameStarted(true);

      timeUpSentRef.current = false;
      roundNumberRef.current = 1;
    });

    // Receive updated game state from server
    socket.on("game-state", (data) => {
      setBoard(data.board);
      setIsXTurn(data.turn === "X");
      setScores(data.scores);

      setRoundFinished(data.roundFinished);
      setRoundWinner(data.winner);
      setTimeUp(data.timeUp);

      // Reset timer when a new round begins
      if (roundNumberRef.current !== data.roundNumber) {
        roundNumberRef.current = data.roundNumber;

        setTimeLeft(data.duration);
        setGameStarted(true);

        timeUpSentRef.current = false;
      }
    });

    // Opponent disconnects
    socket.on("opponent-left", () => {
      alert("Your opponent has left the game.");

      setGameMode("lobby");
      setMyPlayer(null);
      setOpponentConnected(false);

      setBoard(emptyBoard);
      setIsXTurn(true);

      setScores({ X: 0, O: 0, draws: 0 });

      setGameStarted(false);
      setRoundFinished(false);
      setRoundWinner(null);
      setTimeUp(false);
      setTimeLeft(selectedTime * 60);

      roundNumberRef.current = null;
    });

    // Room errors
    socket.on("room-error", (message) => {
      alert(message);

      // Return to lobby if an invitation cannot be joined
      if (autoJoinAttemptedRef.current) {
        setGameMode("lobby");
        setMyPlayer(null);
        setOpponentConnected(false);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [selectedTime]);

  // Create room
  function createRoom() {
    if (!roomName.trim()) {
      alert("Please enter a room name.");
      return;
    }

    if (!socketRef.current?.connected) {
      alert("Not connected to the server. Please try again.");
      return;
    }

    socketRef.current.emit("create-room", {
      roomName: roomName.trim(),
      duration: selectedTime * 60,
    });
  }

  // Join room
  function joinRoom() {
    if (!roomName.trim()) {
      alert("Please enter a room name.");
      return;
    }

    if (!socketRef.current?.connected) {
      alert("Not connected to the server. Please try again.");
      return;
    }

    socketRef.current.emit("join-room", {
      roomName: roomName.trim(),
    });
  }

  // Generate invitation link
  function getInviteLink() {
    return `${window.location.origin}/?room=${encodeURIComponent(roomName)}`;
  }

  // Copy invitation link
  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(getInviteLink());
      alert("Invitation link copied successfully!");
    } catch (error) {
      alert("Unable to copy link. Please copy it manually.");
    }
  }

  // Share invitation on WhatsApp
  function shareOnWhatsApp() {
    const message = `Join my XandoGames Tic-Tac-Toe game!

Room: ${roomName}

Click here to play:
${getInviteLink()}`;

    const whatsappURL =
      `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");
  }

  // Timer countdown
  useEffect(() => {
    if (
      !gameStarted ||
      roundFinished ||
      timeLeft <= 0 ||
      gameMode !== "playing"
    ) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, roundFinished, gameMode, timeLeft]);

  // Tell the server when time is up
  useEffect(() => {
    if (
      timeLeft === 0 &&
      gameStarted &&
      !roundFinished &&
      !timeUpSentRef.current
    ) {
      timeUpSentRef.current = true;

      socketRef.current?.emit("time-up");
    }
  }, [timeLeft, gameStarted, roundFinished]);

  // Handle player moves
  function handleClick(index) {
    if (!gameStarted) return;
    if (roundFinished || grandWinner) return;
    if (!isMyTurn) return;
    if (board[index] !== "") return;
    if (timeLeft === 0) return;

    socketRef.current?.emit("make-move", { index });
  }

  // Start next round
  function nextRound() {
    if (!roundFinished || grandWinner) return;

    socketRef.current?.emit("next-round");
  }

  // Reset scores
  function resetScores() {
    if (!window.confirm("Are you sure you want to reset the scores?")) {
      return;
    }

    socketRef.current?.emit("reset-scores");
  }

  // Change game time
  function changeTime(minute) {
    if (gameMode !== "lobby") return;

    setSelectedTime(minute);
    setTimeLeft(minute * 60);
  }

  return (
    <div className="game">
      <h1>Tic-Tac-Toe</h1>

      {/* LOBBY */}
      {gameMode === "lobby" && (
        <div className="player-settings">
          <h3>Create or Join a Room</h3>

          <input
            type="text"
            placeholder="Room name"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />

          <div className="time-settings">
            <h3>Choose Game Time</h3>

            <div className="time-options">
              {[1, 2, 3, 5].map((minute) => (
                <button
                  key={minute}
                  className={
                    selectedTime === minute ? "active-time" : ""
                  }
                  onClick={() => changeTime(minute)}
                >
                  {minute} Min
                </button>
              ))}
            </div>
          </div>

          <div className="room-buttons">
            <button className="restart" onClick={createRoom}>
              Create Room
            </button>

            <button className="restart" onClick={joinRoom}>
              Join Room
            </button>
          </div>
        </div>
      )}

      {/* WAITING */}
      {gameMode === "waiting" && (
        <div className="player-settings">
          <h3>Room Created Successfully! 🎉</h3>

          <p>
            Room: <strong>{roomName}</strong>
          </p>

          <p>You are Player {myPlayer}</p>

          <p>Waiting for your opponent...</p>

          <div className="invite-section">
            <h3>Invite a Friend</h3>

            <input
              type="text"
              value={getInviteLink()}
              readOnly
            />

            <button
              className="restart"
              onClick={copyInviteLink}
            >
              Copy Invitation Link
            </button>

            <button
              className="restart"
              onClick={shareOnWhatsApp}
            >
              Share on WhatsApp
            </button>
          </div>
        </div>
      )}

      {/* GAME */}
      {gameMode === "playing" && (
        <>
          {/* SCOREBOARD */}
          <div className="scoreboard">
            <p>
              You ({myPlayer}): {scores[myPlayer]}
            </p>

            <p>
              Opponent ({opponent}): {scores[opponent]}
            </p>

            <p>Draws: {scores.draws}</p>

            <h3>First to 3 wins!</h3>
          </div>

          {/* TIMER */}
          <div className="timer">
            <h3>Time Left</h3>
            <h2>{formattedTime}</h2>
          </div>

          {/* GAME STATUS */}
          <h2 className="game-status">
            {grandWinner
              ? grandWinner === myPlayer
                ? "You WIN THE CHAMPIONSHIP! 🏆"
                : "You lose the championship."
              : roundWinner
              ? roundWinner === myPlayer
                ? "You win this round! 🎉"
                : "Opponent wins this round!"
              : roundFinished && timeUp
              ? "Time's up!"
              : roundFinished
              ? "It's a draw!"
              : isMyTurn
              ? "Your turn!"
              : "Opponent's turn..."}
          </h2>

          {/* BOARD */}
          <div className="board">
            {board.map((square, index) => {
              const isWinningSquare =
                roundWinner &&
                winningLines.some(
                  (line) =>
                    line.includes(index) &&
                    line.every(
                      (i) => board[i] === roundWinner
                    )
                );

              return (
                <button
                  className={`square ${
                    isWinningSquare ? "winning-square" : ""
                  }`}
                  key={index}
                  onClick={() => handleClick(index)}
                  disabled={
                    !gameStarted ||
                    !!grandWinner ||
                    roundFinished ||
                    !isMyTurn ||
                    square !== "" ||
                    timeLeft === 0
                  }
                >
                  {square}
                </button>
              );
            })}
          </div>

          {/* BUTTONS */}
          {roundFinished && !grandWinner && (
            <button className="restart" onClick={nextRound}>
              Next Round
            </button>
          )}

          <button className="restart" onClick={resetScores}>
            Reset Scores
          </button>
        </>
      )}
    </div>
  );
}

export default App;
