const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const startButton = document.getElementById('start-button');
const gameOverScreen = document.getElementById('game-over');
const finalScoreDisplay = document.getElementById('final-score');
const restartButton = document.getElementById('restart-button');
const menuButton = document.getElementById('menu-button');
const startScreen = document.getElementById('start-screen');
const singlePlayerButton = document.getElementById('single-player');
const twoPlayerButton = document.getElementById('two-player');
const playerInfo = document.getElementById('player-info');
const instructions = document.getElementById('instructions');
const pauseScreen = document.getElementById('pause-screen');
const resumeButton = document.getElementById('resume-button');
const pauseMenuButton = document.getElementById('pause-menu-button');
const venomInfo = document.getElementById('venom-info');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake1 = [];
let snake2 = [];
let food = {};
let specialFood = {};
let dx1 = 0; // 蛇1水平速度
let dy1 = 0; // 蛀1垂直速度
let dx2 = 0; // 蛇2水平速度
let dy2 = 0; // 蛇2垂直速度
let score1 = 0;
let score2 = 0;
let gameRunning = false;
let gamePaused = false;
let gameLoop;
let gameMode = ''; // 'single' 或 'two'
let specialFoodActive = false;
let specialFoodTimer = 0;
let speedBoost1 = false; // 玩家1是否加速
let speedBoost2 = false; // 玩家2是否加速
let lastSpeedUpdate1 = 0; // 玩家1上次消耗时间
let lastSpeedUpdate2 = 0; // 玩家2上次消耗时间

// 毒液相关变量
let venom1 = []; // 玩家1的毒液
let venom2 = []; // 玩家2的毒液
let lastVenomTime1 = 0; // 玩家1上次发射毒液时间
let lastVenomTime2 = 0; // 玩家2上次发射毒液时间
const VENOM_COOLDOWN = 2000; // 毒液冷却时间(毫秒)

// 新增变量用于独立控制蛇的移动
let lastMoveTime1 = 0;
let lastMoveTime2 = 0;

// 初始化游戏
function initGame() {
    // 初始化蛇1
    snake1 = [
        {x: 10, y: 15}, // 蛇头
        {x: 9, y: 15},
        {x: 8, y: 15}  // 蛇尾
    ];
    
    // 初始化蛇2（仅在双人模式）
    if (gameMode === 'two') {
        snake2 = [
            {x: 20, y: 15}, // 蛇头
            {x: 21, y: 15},
            {x: 22, y: 15}  // 蛇尾
        ];
        // 蛇2初始方向向左
        dx2 = -1;
        dy2 = 0;
    } else {
        snake2 = [];
    }
    
    // 初始化方向(蛇1向右)
    dx1 = 1;
    dy1 = 0;
    
    // 重置分数
    score1 = 0;
    score2 = 0;
    updateScoreDisplay();
    
    // 初始化食物
    placeFood();
    
    // 初始化特殊食物
    specialFoodActive = false;
    specialFoodTimer = 0;
    
    // 重置加速状态
    speedBoost1 = false;
    speedBoost2 = false;
    lastSpeedUpdate1 = Date.now();
    lastSpeedUpdate2 = Date.now();
    
    // 重置移动时间
    lastMoveTime1 = Date.now();
    lastMoveTime2 = Date.now();
    
    // 重置暂停状态
    gamePaused = false;
    
    // 重置毒液
    venom1 = [];
    venom2 = [];
    lastVenomTime1 = 0;
    lastVenomTime2 = 0;
}

// 放置普通食物
function placeFood() {
    food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
    };
    
    // 确保食物不在蛇身上
    for (let segment of snake1) {
        if (segment.x === food.x && segment.y === food.y) {
            placeFood();
            return;
        }
    }
    
    for (let segment of snake2) {
        if (segment.x === food.x && segment.y === food.y) {
            placeFood();
            return;
        }
    }
    
    // 确保食物不在特殊食物上
    if (specialFoodActive && food.x === specialFood.x && food.y === specialFood.y) {
        placeFood();
        return;
    }
}

// 放置特殊食物
function placeSpecialFood() {
    specialFood = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
    };
    
    // 确保特殊食物不在蛇身上
    for (let segment of snake1) {
        if (segment.x === specialFood.x && segment.y === specialFood.y) {
            placeSpecialFood();
            return;
        }
    }
    
    for (let segment of snake2) {
        if (segment.x === specialFood.x && segment.y === specialFood.y) {
            placeSpecialFood();
            return;
        }
    }
    
    // 确保特殊食物不在普通食物上
    if (food.x === specialFood.x && food.y === specialFood.y) {
        placeSpecialFood();
        return;
    }
    
    specialFoodActive = true;
    // 特殊食物在10秒后消失
    specialFoodTimer = 10000 / (gameMode === 'two' ? 110 : 120); // 大约10秒
}

// 绘制菱形
function drawDiamond(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + size/2, y); // 上
    ctx.lineTo(x + size, y + size/2); // 右
    ctx.lineTo(x + size/2, y + size); // 下
    ctx.lineTo(x, y + size/2); // 左
    ctx.closePath();
    ctx.fill();
}

// 绘制游戏元素
function draw() {
    // 清空画布
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制网格线
    ctx.strokeStyle = '#f0f0f0';
    for (let i = 0; i < tileCount; i++) {
        for (let j = 0; j < tileCount; j++) {
            ctx.strokeRect(i * gridSize, j * gridSize, gridSize, gridSize);
        }
    }
    
    // 绘制蛇1
    ctx.fillStyle = '#2196F3';
    for (let segment of snake1) {
        ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);
    }
    
    // 绘制蛇1头（不同颜色）
    ctx.fillStyle = '#0D47A1';
    ctx.fillRect(snake1[0].x * gridSize, snake1[0].y * gridSize, gridSize - 1, gridSize - 1);
    
    // 绘制蛇2（仅在双人模式）
    if (gameMode === 'two') {
        ctx.fillStyle = '#4CAF50';
        for (let segment of snake2) {
            ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);
        }
        
        // 绘制蛇2头（不同颜色）
        ctx.fillStyle = '#1B5E20';
        ctx.fillRect(snake2[0].x * gridSize, snake2[0].y * gridSize, gridSize - 1, gridSize - 1);
    }
    
    // 绘制普通食物
    ctx.fillStyle = '#F44336';
    ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 1, gridSize - 1);
    
    // 绘制特殊食物（蓝色菱形）
    if (specialFoodActive) {
        drawDiamond(specialFood.x * gridSize, specialFood.y * gridSize, gridSize - 1, '#2196F3');
    }
    
    // 绘制玩家1的毒液（紫色）
    ctx.fillStyle = '#9C27B0';
    for (let v of venom1) {
        ctx.fillRect(v.x * gridSize, v.y * gridSize, gridSize - 1, gridSize - 1);
    }
    
    // 绘制玩家2的毒液（橙色）
    ctx.fillStyle = '#FF9800';
    for (let v of venom2) {
        ctx.fillRect(v.x * gridSize, v.y * gridSize, gridSize - 1, gridSize - 1);
    }
}

// 更新游戏状态
function update() {
    const currentTime = Date.now();
    
    // 更新特殊食物计时器
    if (specialFoodActive) {
        specialFoodTimer--;
        if (specialFoodTimer <= 0) {
            specialFoodActive = false;
        }
    }
    
    // 随机生成特殊食物（提高概率到0.5%）
    if (!specialFoodActive && Math.random() < 0.01) {
        placeSpecialFood();
    }
    
    // 处理加速消耗（每2秒消耗一格）
    handleSpeedBoost();
    
    // 更新毒液位置
    updateVenom();
    
    // 检查毒液碰撞
    checkVenomCollision();
    
    // 计算每条蛇是否应该移动
    const moveInterval1 = speedBoost1 ? 60 : 110; // 加速时60ms，正常时110ms
    const moveInterval2 = speedBoost2 ? 60 : 110; // 加速时60ms，正常时110ms
    
    const shouldMoveSnake1 = (currentTime - lastMoveTime1) >= moveInterval1;
    const shouldMoveSnake2 = gameMode === 'two' && (currentTime - lastMoveTime2) >= moveInterval2;
    
    let head1 = null;
    let head2 = null;
    
    // 更新蛇1的位置
    if (shouldMoveSnake1) {
        head1 = {x: snake1[0].x + dx1, y: snake1[0].y + dy1};
        lastMoveTime1 = currentTime;
    }
    
    // 更新蛇2的位置（仅在双人模式）
    if (shouldMoveSnake2) {
        head2 = {x: snake2[0].x + dx2, y: snake2[0].y + dy2};
        lastMoveTime2 = currentTime;
    }
    
    // 单人模式处理
    if (gameMode === 'single') {
        head1 = {x: snake1[0].x + dx1, y: snake1[0].y + dy1};
    }
    
    // 检查碰撞（只检查将要移动的蛇）
    if (head1 && checkCollision(head1, snake1)) {
        if (gameMode === 'two') {
            endGame("玩家2获胜!");
        } else {
            gameOver();
        }
        return;
    }
    
    if (head2 && checkCollision(head2, snake2)) {
        endGame("玩家1获胜!");
        return;
    }
    
    // 检查蛇之间的碰撞（双人模式）
    if (gameMode === 'two') {
        if (head1 && checkCollisionWithSnake(head1, snake2)) {
            endGame("玩家2获胜!");
            return;
        }
        
        if (head2 && checkCollisionWithSnake(head2, snake1)) {
            endGame("玩家1获胜!");
            return;
        }
    }
    
    // 检查是否吃到食物
    let foodEaten = false;
    let specialFoodEaten = false;
    
    // 检查蛇1是否吃到食物
    if (head1) {
        if (head1.x === food.x && head1.y === food.y) {
            score1 += 10;
            updateScoreDisplay();
            foodEaten = true;
            // 增加蛇长度
            const tail = snake1[snake1.length - 1];
            snake1.push({x: tail.x, y: tail.y});
        } else if (specialFoodActive && head1.x === specialFood.x && head1.y === specialFood.y) {
            score1 += 20;
            updateScoreDisplay();
            specialFoodEaten = true;
            specialFoodActive = false;
            
            // 增加两格长度
            const lastSegment = snake1[snake1.length - 1];
            const secondLastSegment = snake1[snake1.length - 2];
            let newSegment1, newSegment2;
            
            if (lastSegment.x === secondLastSegment.x) {
                const direction = lastSegment.y > secondLastSegment.y ? 1 : -1;
                newSegment1 = {x: lastSegment.x, y: lastSegment.y + direction};
                newSegment2 = {x: lastSegment.x, y: lastSegment.y + 2 * direction};
            } else {
                const direction = lastSegment.x > secondLastSegment.x ? 1 : -1;
                newSegment1 = {x: lastSegment.x + direction, y: lastSegment.y};
                newSegment2 = {x: lastSegment.x + 2 * direction, y: lastSegment.y};
            }
            
            snake1.push(newSegment1);
            snake1.push(newSegment2);
        } else {
            // 只有在没有吃到食物时才移除尾部
            snake1.pop();
        }
        
        // 添加新头部
        snake1.unshift(head1);
    }
    
    // 检查蛇2是否吃到食物（双人模式）
    if (gameMode === 'two' && head2) {
        if (head2.x === food.x && head2.y === food.y) {
            score2 += 10;
            updateScoreDisplay();
            foodEaten = true;
            // 增加蛇长度
            const tail = snake2[snake2.length - 1];
            snake2.push({x: tail.x, y: tail.y});
        } else if (specialFoodActive && head2.x === specialFood.x && head2.y === specialFood.y) {
            score2 += 20;
            updateScoreDisplay();
            specialFoodEaten = true;
            specialFoodActive = false;
            
            // 增加两格长度
            const lastSegment = snake2[snake2.length - 1];
            const secondLastSegment = snake2[snake2.length - 2];
            let newSegment1, newSegment2;
            
            if (lastSegment.x === secondLastSegment.x) {
                const direction = lastSegment.y > secondLastSegment.y ? 1 : -1;
                newSegment1 = {x: lastSegment.x, y: lastSegment.y + direction};
                newSegment2 = {x: lastSegment.x, y: lastSegment.y + 2 * direction};
            } else {
                const direction = lastSegment.x > secondLastSegment.x ? 1 : -1;
                newSegment1 = {x: lastSegment.x + direction, y: lastSegment.y};
                newSegment2 = {x: lastSegment.x + 2 * direction, y: lastSegment.y};
            }
            
            snake2.push(newSegment1);
            snake2.push(newSegment2);
        } else {
            // 只有在没有吃到食物时才移除尾部
            snake2.pop();
        }
        
        // 添加新头部
        snake2.unshift(head2);
    }
    
    // 如果普通食物被吃掉，放置新食物
    if (foodEaten) {
        placeFood();
    }
    
    // 如果特殊食物被吃掉，重置特殊食物
    if (specialFoodEaten) {
        specialFoodActive = false;
    }
}

// 检查碰撞（撞墙或撞自己）
function checkCollision(head, snake) {
    // 检查是否撞墙
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }
    
    // 检查是否撞到自己（不包括尾部，因为尾部会移动）
    for (let i = 0; i < snake.length - 1; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    return false;
}

// 棣查是否撞到另一条蛇
function checkCollisionWithSnake(head, snake) {
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) {
            return true;
        }
    }
    return false;
}

// 更新分数显示
function updateScoreDisplay() {
    if (gameMode === 'two') {
        scoreDisplay.textContent = '玩家1: ' + score1 + '  玩家2: ' + score2;
    } else {
        scoreDisplay.textContent = '得分: ' + score1;
    }
}

// 处理加速消耗
function handleSpeedBoost() {
    const currentTime = Date.now();
    
    // 玩家1加速消耗（蛇长度必须至少为4才能加速）
    if (gameMode === 'two' && speedBoost1 && snake1.length >= 4) {
        if (currentTime - lastSpeedUpdate1 >= 2000) { // 每2秒
            snake1.pop(); // 消耗一格
            lastSpeedUpdate1 = currentTime;
            updateScoreDisplay();
            
            // 检查蛇是否还活着（最小长度为3）
            if (snake1.length < 3) {
                endGame("玩家2获胜!");
                return;
            }
        }
    }
    
    // 玩家2加速消耗（蛇长度必须至少为4才能加速）
    if (gameMode === 'two' && speedBoost2 && snake2.length >= 4) {
        if (currentTime - lastSpeedUpdate2 >= 2000) { // 每2秒
            snake2.pop(); // 消耗一格
            lastSpeedUpdate2 = currentTime;
            updateScoreDisplay();
            
            // 检查蛇是否还活着（最小长度为3）
            if (snake2.length < 3) {
                endGame("玩家1获胜!");
                return;
            }
        }
    }
}

// 游戏主循环
function gameStep() {
    if (gamePaused) return;
    
    update();
    draw();
    
    if (gameRunning && !gamePaused) {
        // 使用更快的更新频率以支持独立移动
        let speed = gameMode === 'two' ? 30 : 120;
        gameLoop = setTimeout(gameStep, speed);
    }
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    gamePaused = false;
    clearTimeout(gameLoop);
    
    // 显示游戏结束界面
    finalScoreDisplay.textContent = score1;
    gameOverScreen.style.display = 'flex';
    pauseScreen.style.display = 'none'; // 确保隐藏暂停界面
}

// 双人模式结束游戏
function endGame(message) {
    gameRunning = false;
    gamePaused = false;
    clearTimeout(gameLoop);
    
    // 显示游戏结束界面
    document.querySelector('#game-over h2').textContent = message;
    finalScoreDisplay.textContent = `玩家1: ${score1}  玩家2: ${score2}`;
    gameOverScreen.style.display = 'flex';
    pauseScreen.style.display = 'none'; // 确保隐藏暂停界面
}

// 暂停/恢复游戏
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    
    if (gamePaused) {
        // 暂停游戏
        clearTimeout(gameLoop);
        pauseScreen.style.display = 'flex';
    } else {
        // 恢复游戏
        pauseScreen.style.display = 'none';
        gameStep();
    }
}

// 重新开始游戏
function restartGame() {
    gameOverScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    document.querySelector('#game-over h2').textContent = '游戏结束';
    initGame();
    gameRunning = true;
    gameStep();
}

// 返回主菜单
function backToMenu() {
    gameOverScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    startScreen.style.display = 'flex';
    gameRunning = false;
    gamePaused = false;
    clearTimeout(gameLoop);
}

// 处理键盘输入
function handleKeyPress(e) {
    // 防止方向键等触发浏览器默认行为
    if (['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
    }
    
    // ESC键暂停/恢复游戏
    if (e.key === 'Escape') {
        togglePause();
        return;
    }
    
    // 只有在游戏运行且未暂停时才处理方向键
    if (!gameRunning || gamePaused) return;
    
    // 发射毒液
    if (gameMode === 'two') {
        const currentTime = Date.now();
        
        // 玩家1发射毒液 (空格键)
        if (e.key === ' ' && currentTime - lastVenomTime1 >= VENOM_COOLDOWN && snake1.length > 1) {
            // 添加毒液，位置为蛇头前方一格
            const venomX = snake1[0].x + dx1;
            const venomY = snake1[0].y + dy1;
            venom1.push({x: venomX, y: venomY, dx: dx1, dy: dy1});
            lastVenomTime1 = currentTime;
        }
        
        // 玩家2发射毒液 (数字1键)
        if (e.key === '1' && currentTime - lastVenomTime2 >= VENOM_COOLDOWN && snake2.length > 1) {
            // 添加毒液，位置为蛇头前方一格
            const venomX = snake2[0].x + dx2;
            const venomY = snake2[0].y + dy2;
            venom2.push({x: venomX, y: venomY, dx: dx2, dy: dy2});
            lastVenomTime2 = currentTime;
        }
    }
    
    // 单人模式控制 (WASD)
    if (gameMode === 'single') {
        // W - 上
        if (e.key === 'w' && dy1 === 0) {
            dx1 = 0;
            dy1 = -1;
        }
        // A - 左
        else if (e.key === 'a' && dx1 === 0) {
            dx1 = -1;
            dy1 = 0;
        }
        // S - 下
        else if (e.key === 's' && dy1 === 0) {
            dx1 = 0;
            dy1 = 1;
        }
        // D - 右
        else if (e.key === 'd' && dx1 === 0) {
            dx1 = 1;
            dy1 = 0;
        }
    }
    // 双人模式控制
    else if (gameMode === 'two') {
        // 玩家1控制 (WASD + J加速)
        // W - 上
        if (e.key === 'w' && dy1 === 0) {
            dx1 = 0;
            dy1 = -1;
        }
        // A - 左
        else if (e.key === 'a' && dx1 === 0) {
            dx1 = -1;
            dy1 = 0;
        }
        // S - 下
        else if (e.key === 's' && dy1 === 0) {
            dx1 = 0;
            dy1 = 1;
        }
        // D - 右
        else if (e.key === 'd' && dx1 === 0) {
            dx1 = 1;
            dy1 = 0;
        }
        // J - 玩家1加速（需要长度至少为4）
        else if (e.key === 'j' && snake1.length >= 4) {
            speedBoost1 = true;
        }
        
        // 玩家2控制 (方向键 + +加速)
        // 上
        if (e.key === 'ArrowUp' && dy2 === 0) {
            dx2 = 0;
            dy2 = -1;
        }
        // 左
        else if (e.key === 'ArrowLeft' && dx2 === 0) {
            dx2 = -1;
            dy2 = 0;
        }
        // 下
        else if (e.key === 'ArrowDown' && dy2 === 0) {
            dx2 = 0;
            dy2 = 1;
        }
        // 右
        else if (e.key === 'ArrowRight' && dx2 === 0) {
            dx2 = 1;
            dy2 = 0;
        }
        // + - 玩家2加速（需要长度至少为4）
        else if (e.key === '+' && snake2.length >= 4) {
            speedBoost2 = true;
        }
    }
}

// 处理按键释放
function handleKeyRelease(e) {
    if (!gameRunning || gamePaused) return;
    
    // 双人模式下处理加速键释放
    if (gameMode === 'two') {
        // J - 玩家1停止加速
        if (e.key === 'j') {
            speedBoost1 = false;
        }
        // + - 玩家2停止加速
        else if (e.key === '+') {
            speedBoost2 = false;
        }
    }
}

// 开始游戏
function startGame(mode) {
    gameMode = mode;
    startScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    
    // 更新说明文字
    if (gameMode === 'single') {
        instructions.textContent = '使用 W、A、S、D 键控制方向';
        playerInfo.textContent = '';
        venomInfo.style.display = 'none';
    } else {
        instructions.textContent = '玩家1: WASD 控制，J 加速，空格发射毒液  玩家2: 方向键控制，+ 加速，1发射毒液';
        venomInfo.style.display = 'block';
        playerInfo.innerHTML = '玩家1:<span style="color: #2196F3;"> ■ </span><br>玩家2:<span style="color: #4CAF50;"> ■ </span>';
    }
    
    initGame();
    gameRunning = true;
    gameStep();
}

// 更新毒液位置
function updateVenom() {
    // 更新玩家1的毒液
    for (let i = venom1.length - 1; i >= 0; i--) {
        const v = venom1[i];
        // 降低毒液速度（原来每次移动1格，现在每次移动0.5格，即每2次移动1格）
        v.x += v.dx * 0.5;
        v.y += v.dy * 0.5;
        
        // 移除超出边界的毒液
        if (v.x < 0 || v.x >= tileCount || v.y < 0 || v.y >= tileCount) {
            venom1.splice(i, 1);
        }
    }
    
    // 更新玩家2的毒液
    for (let i = venom2.length - 1; i >= 0; i--) {
        const v = venom2[i];
        // 降低毒液速度（原来每次移动1格，现在每次移动0.5格，即每2次移动1格）
        v.x += v.dx * 0.5;
        v.y += v.dy * 0.5;
        
        // 移除超出边界的毒液
        if (v.x < 0 || v.x >= tileCount || v.y < 0 || v.y >= tileCount) {
            venom2.splice(i, 1);
        }
    }
}

// 检查毒液碰撞
function checkVenomCollision() {
    // 检查玩家1的毒液是否碰到蛇
    for (let i = venom1.length - 1; i >= 0; i--) {
        const v = venom1[i];
        
        // 检查是否碰到玩家1自己
        for (let j = 1; j < snake1.length; j++) { // 从1开始，避免检测蛇头
            if (Math.abs(v.x - snake1[j].x) < 1 && Math.abs(v.y - snake1[j].y) < 1) {
                // 移除碰到的蛇身段
                snake1.splice(j, 1);
                // 移除毒液
                venom1.splice(i, 1);
                updateScoreDisplay();
                
                // 检查蛇是否还活着（最小长度为3）
                if (snake1.length < 3) {
                    endGame("玩家2获胜!");
                    return;
                }
                break;
            }
        }
        
        // 检查是否碰到玩家2
        for (let j = 0; j < snake2.length; j++) {
            if (Math.abs(v.x - snake2[j].x) < 1 && Math.abs(v.y - snake2[j].y) < 1) {
                // 移除碰到的蛇身段
                snake2.splice(j, 1);
                // 移除毒液
                venom1.splice(i, 1);
                updateScoreDisplay();
                
                // 检查蛇是否还活着
                // 如果蛇长度变为3，则直接淘汰
                if (snake2.length <= 3) {
                    endGame("玩家1获胜!");
                    return;
                }
                break;
            }
        }
    }
    
    // 检查玩家2的毒液是否碰到蛇
    for (let i = venom2.length - 1; i >= 0; i--) {
        const v = venom2[i];
        
        // 检查是否碰到玩家1
        for (let j = 0; j < snake1.length; j++) {
            if (Math.abs(v.x - snake1[j].x) < 1 && Math.abs(v.y - snake1[j].y) < 1) {
                // 移除碰到的蛇身段
                snake1.splice(j, 1);
                // 移除毒液
                venom2.splice(i, 1);
                updateScoreDisplay();
                
                // 检查蛇是否还活着
                // 如果蛇长度变为3，则直接淘汰
                if (snake1.length <= 3) {
                    endGame("玩家2获胜!");
                    return;
                }
                break;
            }
        }
        
        // 检查是否碰到玩家2自己
        for (let j = 1; j < snake2.length; j++) { // 从1开始，避免检测蛇头
            if (Math.abs(v.x - snake2[j].x) < 1 && Math.abs(v.y - snake2[j].y) < 1) {
                // 移除碰到的蛇身段
                snake2.splice(j, 1);
                // 移除毒液
                venom2.splice(i, 1);
                updateScoreDisplay();
                
                // 检查蛇是否还活着（最小长度为3）
                if (snake2.length < 3) {
                    endGame("玩家1获胜!");
                    return;
                }
                break;
            }
        }
    }
}

// 事件监听器
singlePlayerButton.addEventListener('click', () => startGame('single'));
twoPlayerButton.addEventListener('click', () => startGame('two'));
restartButton.addEventListener('click', restartGame);
menuButton.addEventListener('click', backToMenu);
resumeButton.addEventListener('click', togglePause);
pauseMenuButton.addEventListener('click', backToMenu);
document.addEventListener('keydown', handleKeyPress);
document.addEventListener('keyup', handleKeyRelease);

// 初始化游戏界面
draw();