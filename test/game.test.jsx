
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import App from "../src/App";

afterEach(function () {
  cleanup();
  vi.useRealTimers();
});

describe("Tic-Tac-Toe Timer Tests", function () {

  it("should start the timer when the first square is clicked", function () {
    vi.useFakeTimers();

    render(<App />);

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 1 name (X)"),
      { target: { value: "Ayo" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 2 name (O)"),
      { target: { value: "Tunde" } }
    );

    fireEvent.click(screen.getByText("Enter"));

    const squares = document.querySelectorAll(".square");

    expect(squares[0]).toBeEmptyDOMElement();

    fireEvent.click(squares[0]);

    expect(squares[0]).toHaveTextContent("X");

    expect(screen.getByText("02:00")).toBeInTheDocument();

    act(function () {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText("01:59")).toBeInTheDocument();
  });

  it("should end the game when the timer reaches zero", function () {
    vi.useFakeTimers();

    render(<App />);

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 1 name (X)"),
      { target: { value: "Ayo" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 2 name (O)"),
      { target: { value: "Tunde" } }
    );

    fireEvent.click(screen.getByText("Enter"));

    const squares = document.querySelectorAll(".square");

    fireEvent.click(squares[0]);

    act(function () {
      vi.advanceTimersByTime(120000);
    });

    expect(screen.getByText("Time's up!")).toBeInTheDocument();

    fireEvent.click(squares[1]);

    expect(squares[1]).toBeEmptyDOMElement();
  });

});

describe("Tic-Tac-Toe Player Turn Tests", function () {

  function startGame() {
    render(<App />);

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 1 name (X)"),
      { target: { value: "Ayo" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 2 name (O)"),
      { target: { value: "Tunde" } }
    );

    fireEvent.click(screen.getByText("Enter"));
  }

  it("should allow X to play first", function () {
    startGame();

    expect(screen.getByText("Ayo's turn")).toBeInTheDocument();

    const squares = document.querySelectorAll(".square");

    fireEvent.click(squares[0]);

    expect(squares[0]).toHaveTextContent("X");
  });

  it("should switch to O after X plays", function () {
    startGame();

    const squares = document.querySelectorAll(".square");

    fireEvent.click(squares[0]);

    expect(squares[0]).toHaveTextContent("X");
    expect(screen.getByText("Tunde's turn")).toBeInTheDocument();

    fireEvent.click(squares[1]);

    expect(squares[1]).toHaveTextContent("O");
    expect(screen.getByText("Ayo's turn")).toBeInTheDocument();
  });

  it("should prevent a player from playing on an occupied square", function () {
    startGame();

    const squares = document.querySelectorAll(".square");

    fireEvent.click(squares[0]);

    expect(squares[0]).toHaveTextContent("X");

    fireEvent.click(squares[0]);

    expect(squares[0]).toHaveTextContent("X");
    expect(screen.getByText("Tunde's turn")).toBeInTheDocument();
  });

});

describe("Tic-Tac-Toe Winning Tests", function () {

  const winningCombinations = [
    { name: "top row", line: [0, 1, 2] },
    { name: "middle row", line: [3, 4, 5] },
    { name: "bottom row", line: [6, 7, 8] },
    { name: "left column", line: [0, 3, 6] },
    { name: "middle column", line: [1, 4, 7] },
    { name: "right column", line: [2, 5, 8] },
    { name: "main diagonal", line: [0, 4, 8] },
    { name: "other diagonal", line: [2, 4, 6] },
  ];

  function startGame() {
    render(<App />);

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 1 name (X)"),
      { target: { value: "Ayo" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter Player 2 name (O)"),
      { target: { value: "Tunde" } }
    );

    fireEvent.click(screen.getByText("Enter"));
  }

  function getSafeOpponentMoves(targetLine) {
    const available = [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .filter(function (index) {
        return !targetLine.includes(index);
      });

    for (let i = 0; i < available.length; i++) {
      for (let j = i + 1; j < available.length; j++) {
        for (let k = j + 1; k < available.length; k++) {

          const candidate = [
            available[i],
            available[j],
            available[k],
          ];

          const createsWin = winningCombinations.some(
            function (combination) {
              return combination.line.every(function (index) {
                return candidate.includes(index);
              });
            }
          );

          if (!createsWin) {
            return candidate;
          }
        }
      }
    }

    throw new Error("No safe opponent moves found");
  }

  winningCombinations.forEach(function (combination) {

    it("should declare X winner for " + combination.name, function () {
      startGame();

      const squares = document.querySelectorAll(".square");
      const [a, b, c] = combination.line;
      const opponentMoves = getSafeOpponentMoves(combination.line);

      fireEvent.click(squares[a]);
      fireEvent.click(squares[opponentMoves[0]]);

      fireEvent.click(squares[b]);
      fireEvent.click(squares[opponentMoves[1]]);

      fireEvent.click(squares[c]);

      expect(
        screen.getByText("Ayo wins this round!")
      ).toBeInTheDocument();
    });

    it("should declare O winner for " + combination.name, function () {
      startGame();

      const squares = document.querySelectorAll(".square");
      const [a, b, c] = combination.line;
      const opponentMoves = getSafeOpponentMoves(combination.line);

      fireEvent.click(squares[opponentMoves[0]]);
      fireEvent.click(squares[a]);

      fireEvent.click(squares[opponentMoves[1]]);
      fireEvent.click(squares[b]);

      fireEvent.click(squares[opponentMoves[2]]);
      fireEvent.click(squares[c]);

      expect(
        screen.getByText("Tunde wins this round!")
      ).toBeInTheDocument();
    });

  });

});


