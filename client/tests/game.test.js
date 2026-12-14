
import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from "vitest";

const $ = (id) => document.getElementById(id);

function clickCell(index) {
    document.querySelectorAll("#board .cell")[index].click();
}

function playMoves(moves) {
    moves.forEach(clickCell);
}

beforeEach(async () => {
    vi.resetModules();
    sessionStorage.clear();

    // Create the DOM elements required by app.js.
    document.body.innerHTML = `
        <div id="board"></div>
        <div id="turn"></div>
        <div id="status"></div>
        <div id="round"></div>
        <div id="score-x"></div>
        <div id="score-o"></div>
        <div id="score-draws"></div>
        <div id="total-x"></div>
        <div id="total-o"></div>
        <div id="sync-status"></div>
        <div id="error"></div>
        <button id="next-round"></button>
        <button id="new-match"></button>
    `;

    // Simulate successful Flask API responses.
    vi.stubGlobal("fetch", vi.fn(async (url) => ({
        ok: true,
        json: async () => ({
            x: url === "/win/x" ? 1 : 0,
            o: url === "/win/o" ? 1 : 0
        })
    })));

    // Prevent real background polling.
    vi.stubGlobal("setInterval", vi.fn());

    // Automatically confirm match resets.
    vi.stubGlobal("confirm", vi.fn(() => true));

    // Execute the real application.
    await import("../app.js");
});

afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
    document.body.innerHTML = "";
});

describe("Tic-Tac-Toe frontend", () => {

    it("initializes an empty board", () => {
        const cells = document.querySelectorAll(".cell");

        expect(cells).toHaveLength(9);
        expect($("turn").textContent).toBe("X");
        expect($("round").textContent).toBe("Round 1");

        cells.forEach(cell => {
            expect(cell.textContent).toBe("");
        });
    });

    it("alternates player turns", () => {
        clickCell(0);
        expect($("turn").textContent).toBe("O");

        clickCell(1);
        expect($("turn").textContent).toBe("X");
    });

    it("prevents playing an occupied cell", () => {
        clickCell(0);
        clickCell(0);

        const cell = document.querySelectorAll(".cell")[0];

        expect(cell.textContent).toBe("X");
        expect(cell.disabled).toBe(true);
        expect($("turn").textContent).toBe("O");
    });

    it("detects a horizontal X win", async () => {
        playMoves([0, 3, 1, 4, 2]);

        expect($("status").textContent)
            .toContain("Player X wins");

        expect($("score-x").textContent).toBe("1");

        await vi.waitFor(() => {
            expect($("total-x").textContent).toBe("1");
        });

        expect(fetch).toHaveBeenCalledWith(
            "/win/x",
            { method: "POST" }
        );
    });

    it("detects a vertical O win", async () => {
        playMoves([1, 0, 2, 3, 8, 6]);

        expect($("status").textContent)
            .toContain("Player O wins");

        expect($("score-o").textContent).toBe("1");

        await vi.waitFor(() => {
            expect($("total-o").textContent).toBe("1");
        });
    });

    it("detects a diagonal win", async () => {
        playMoves([0, 1, 4, 2, 8]);

        expect($("status").textContent)
            .toContain("Player X wins");

        await vi.waitFor(() => {
            expect($("next-round").disabled).toBe(false);
        });
    });

    it("detects a draw", () => {
        playMoves([0, 1, 2, 4, 3, 5, 7, 6, 8]);

        expect($("status").textContent)
            .toBe("It's a draw!");

        expect($("score-draws").textContent).toBe("1");
    });

    it("starts the next round and preserves scores", async () => {
        playMoves([0, 3, 1, 4, 2]);

        await vi.waitFor(() => {
            expect($("next-round").disabled).toBe(false);
        });

        $("next-round").click();

        expect($("round").textContent).toBe("Round 2");
        expect($("score-x").textContent).toBe("1");
        expect($("turn").textContent).toBe("X");

        document.querySelectorAll(".cell").forEach(cell => {
            expect(cell.textContent).toBe("");
        });
    });

    it("resets the current match", async () => {
        playMoves([0, 3, 1, 4, 2]);

        await vi.waitFor(() => {
            expect($("new-match").disabled).toBe(false);
        });

        $("new-match").click();

        expect($("score-x").textContent).toBe("0");
        expect($("score-o").textContent).toBe("0");
        expect($("round").textContent).toBe("Round 1");

        // Permanent server scores must remain unchanged.
        expect($("total-x").textContent).toBe("1");
    });

    it("saves game progress in session storage", () => {
        clickCell(0);

        const saved = JSON.parse(
            sessionStorage.getItem(
                "tic-tac-toe-current-session-v2"
            )
        );

        expect(saved.board[0]).toBe("X");
        expect(saved.turn).toBe("O");
    });

    it("retrieves overall wins from the server", async () => {
        expect(fetch).toHaveBeenCalledWith(
            "/wins",
            { cache: "no-store" }
        );

        await vi.waitFor(() => {
            expect($("sync-status").textContent)
                .toContain("synchronized");
        });
    });
});
