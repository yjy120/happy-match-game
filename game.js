const BOARD_SIZE = 8;
const CANDY_TYPES = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒'];
const INITIAL_MOVES = 30;

let board = [];
let selectedCell = null;
let score = 0;
let moves = INITIAL_MOVES;
let level = 1;
let isProcessing = false;

const gameBoard = document.getElementById('gameBoard');
const scoreDisplay = document.getElementById('score');
const movesDisplay = document.getElementById('moves');
const levelDisplay = document.getElementById('level');
const restartBtn = document.getElementById('restartBtn');
const hintBtn = document.getElementById('hintBtn');
const gameOverModal = document.getElementById('gameOverModal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const finalScore = document.getElementById('finalScore');
const playAgainBtn = document.getElementById('playAgainBtn');

function initBoard() {
    board = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
        board[row] = [];
        for (let col = 0; col < BOARD_SIZE; col++) {
            let candy;
            do {
                candy = CANDY_TYPES[Math.floor(Math.random() * CANDY_TYPES.length)];
            } while (wouldCreateMatch(row, col, candy));
            board[row][col] = candy;
        }
    }
}

function wouldCreateMatch(row, col, candy) {
    if (col >= 2 && board[row][col - 1] === candy && board[row][col - 2] === candy) {
        return true;
    }
    if (row >= 2 && board[row - 1] && board[row - 2] && board[row - 1][col] === candy && board[row - 2][col] === candy) {
        return true;
    }
    return false;
}

function renderBoard() {
    gameBoard.innerHTML = '';
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.textContent = board[row][col];
            cell.dataset.row = row;
            cell.dataset.col = col;
            cell.addEventListener('click', () => handleCellClick(row, col));
            gameBoard.appendChild(cell);
        }
    }
}

function handleCellClick(row, col) {
    if (isProcessing || moves <= 0) return;
    
    const cellElement = getCellElement(row, col);
    
    if (selectedCell === null) {
        selectedCell = { row, col };
        cellElement.classList.add('selected');
    } else {
        const prevCell = getCellElement(selectedCell.row, selectedCell.col);
        prevCell.classList.remove('selected');
        
        if (isAdjacent(selectedCell.row, selectedCell.col, row, col)) {
            swapCandies(selectedCell.row, selectedCell.col, row, col);
        } else {
            selectedCell = { row, col };
            cellElement.classList.add('selected');
            return;
        }
        selectedCell = null;
    }
}

function getCellElement(row, col) {
    return gameBoard.children[row * BOARD_SIZE + col];
}

function isAdjacent(row1, col1, row2, col2) {
    const rowDiff = Math.abs(row1 - row2);
    const colDiff = Math.abs(col1 - col2);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

async function swapCandies(row1, col1, row2, col2) {
    isProcessing = true;
    
    const temp = board[row1][col1];
    board[row1][col1] = board[row2][col2];
    board[row2][col2] = temp;
    
    renderBoard();
    
    const matches = findMatches();
    
    if (matches.length > 0) {
        moves--;
        updateDisplay();
        await processMatches();
    } else {
        const temp = board[row1][col1];
        board[row1][col1] = board[row2][col2];
        board[row2][col2] = temp;
        renderBoard();
    }
    
    isProcessing = false;
    
    checkGameOver();
}

function findMatches() {
    const matches = new Set();
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE - 2; col++) {
            const candy = board[row][col];
            if (candy && board[row][col + 1] === candy && board[row][col + 2] === candy) {
                matches.add(`${row},${col}`);
                matches.add(`${row},${col + 1}`);
                matches.add(`${row},${col + 2}`);
            }
        }
    }
    
    for (let row = 0; row < BOARD_SIZE - 2; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const candy = board[row][col];
            if (candy && board[row + 1][col] === candy && board[row + 2][col] === candy) {
                matches.add(`${row},${col}`);
                matches.add(`${row + 1},${col}`);
                matches.add(`${row + 2},${col}`);
            }
        }
    }
    
    return Array.from(matches).map(pos => {
        const [row, col] = pos.split(',').map(Number);
        return { row, col };
    });
}

async function processMatches() {
    let hasMatches = true;
    
    while (hasMatches) {
        const matches = findMatches();
        
        if (matches.length > 0) {
            score += matches.length * 10;
            updateDisplay();
            
            matches.forEach(({ row, col }) => {
                const cell = getCellElement(row, col);
                cell.classList.add('matched');
            });
            
            await sleep(400);
            
            matches.forEach(({ row, col }) => {
                board[row][col] = null;
            });
            
            await dropCandies();
            renderBoard();
            await sleep(300);
        } else {
            hasMatches = false;
        }
    }
}

async function dropCandies() {
    for (let col = 0; col < BOARD_SIZE; col++) {
        let emptyRow = BOARD_SIZE - 1;
        
        for (let row = BOARD_SIZE - 1; row >= 0; row--) {
            if (board[row][col] !== null) {
                if (row !== emptyRow) {
                    board[emptyRow][col] = board[row][col];
                    board[row][col] = null;
                }
                emptyRow--;
            }
        }
        
        for (let row = emptyRow; row >= 0; row--) {
            board[row][col] = CANDY_TYPES[Math.floor(Math.random() * CANDY_TYPES.length)];
        }
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function updateDisplay() {
    scoreDisplay.textContent = score;
    movesDisplay.textContent = moves;
    levelDisplay.textContent = level;
}

function checkGameOver() {
    if (moves <= 0) {
        showGameOver();
    } else if (!hasValidMoves()) {
        shuffleBoard();
    }
}

function hasValidMoves() {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (col < BOARD_SIZE - 1) {
                swap(row, col, row, col + 1);
                if (findMatches().length > 0) {
                    swap(row, col, row, col + 1);
                    return true;
                }
                swap(row, col, row, col + 1);
            }
            if (row < BOARD_SIZE - 1) {
                swap(row, col, row + 1, col);
                if (findMatches().length > 0) {
                    swap(row, col, row + 1, col);
                    return true;
                }
                swap(row, col, row + 1, col);
            }
        }
    }
    return false;
}

function swap(row1, col1, row2, col2) {
    const temp = board[row1][col1];
    board[row1][col1] = board[row2][col2];
    board[row2][col2] = temp;
}

function shuffleBoard() {
    initBoard();
    renderBoard();
}

function showGameOver() {
    gameOverModal.classList.add('show');
    if (score >= 500) {
        modalTitle.textContent = '🎉 恭喜过关！';
        modalMessage.innerHTML = `你的分数: <span id="finalScore">${score}</span><br>准备进入下一关！`;
    } else {
        modalTitle.textContent = '😅 游戏结束';
        modalMessage.innerHTML = `你的分数: <span id="finalScore">${score}</span><br>再接再厉！`;
    }
}

function restartGame() {
    gameOverModal.classList.remove('show');
    if (score >= 500) {
        level++;
        moves = INITIAL_MOVES;
    } else {
        score = 0;
        moves = INITIAL_MOVES;
    }
    initBoard();
    renderBoard();
    updateDisplay();
}

function showHint() {
    if (isProcessing) return;
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (col < BOARD_SIZE - 1) {
                swap(row, col, row, col + 1);
                if (findMatches().length > 0) {
                    swap(row, col, row, col + 1);
                    highlightHint(row, col, row, col + 1);
                    return;
                }
                swap(row, col, row, col + 1);
            }
            if (row < BOARD_SIZE - 1) {
                swap(row, col, row + 1, col);
                if (findMatches().length > 0) {
                    swap(row, col, row + 1, col);
                    highlightHint(row, col, row + 1, col);
                    return;
                }
                swap(row, col, row + 1, col);
            }
        }
    }
    shuffleBoard();
}

function highlightHint(row1, col1, row2, col2) {
    const cell1 = getCellElement(row1, col1);
    const cell2 = getCellElement(row2, col2);
    
    cell1.style.boxShadow = '0 0 20px #00ff00';
    cell2.style.boxShadow = '0 0 20px #00ff00';
    
    setTimeout(() => {
        cell1.style.boxShadow = '';
        cell2.style.boxShadow = '';
    }, 1000);
}

restartBtn.addEventListener('click', () => {
    score = 0;
    moves = INITIAL_MOVES;
    level = 1;
    initBoard();
    renderBoard();
    updateDisplay();
});

hintBtn.addEventListener('click', showHint);
playAgainBtn.addEventListener('click', restartGame);

initBoard();
renderBoard();
updateDisplay();