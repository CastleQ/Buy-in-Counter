document.addEventListener('DOMContentLoaded', () => {
    // ## 1. HTML 요소 별명 붙이기
    const pageA = document.getElementById('page-a');
    const pageB = document.getElementById('page-b');
    const goToBButton = document.getElementById('go-to-b-button');
    const saveGameButton = document.getElementById('save-game-button');
    const buyInAmountInput = document.getElementById('buy-in-amount');
    const startingChipsInput = document.getElementById('starting-chips');
    const playerListA = document.getElementById('player-list-a');
    const playerListB = document.getElementById('player-list-b');
    const totalBuyInCountSpanA = document.getElementById('total-buy-in-count');
    const totalBuyInFeeSpanA = document.getElementById('total-buy-in-fee');
    const gameNameInput = document.getElementById('game-name');
    const backToAButton = document.getElementById('back-to-a-button');
    const loadPlayersButton = document.getElementById('load-previous-players');

    // [NEW: 확률계산기 및 모달 관련 요소 추가]
    const floatingCalcBtn = document.getElementById('floating-calc-btn');
    const modal = document.getElementById('custom-modal');
    const modalMessage = document.getElementById('modal-message');

    let players = [];
    let gameIdToUpdate = null;
    let isDirty = false;
    let chipsEdited = false; // 스타팅 칩을 직접 고치기 전까지는 바인 금액 x10을 따라간다

    // ## 2. 기능 함수들

    // [NEW: 커스텀 컨펌 모달 제어 함수]
    function showConfirm(msg, onConfirm) {
        if (!modal) return;
        // \n 줄바꿈이 적용되도록 innerText 사용
        modalMessage.innerText = msg;
        modal.style.display = 'flex';
        
        const currentConfirmBtn = document.getElementById('modal-confirm');
        const newConfirmBtn = currentConfirmBtn.cloneNode(true);
        currentConfirmBtn.parentNode.replaceChild(newConfirmBtn, currentConfirmBtn);
        
        const currentCancelBtn = document.getElementById('modal-cancel');
        const newCancelBtn = currentCancelBtn.cloneNode(true);
        currentCancelBtn.parentNode.replaceChild(newCancelBtn, currentCancelBtn);
        
        newConfirmBtn.onclick = () => {
            modal.style.display = 'none';
            onConfirm();
        };
        newCancelBtn.onclick = () => {
            modal.style.display = 'none';
        };
    }

    function updateStartingChips() {
        if (!chipsEdited) startingChipsInput.value = (Number(buyInAmountInput.value) || 0) * 10;
    }

    // 칩 1개가 몇 원인지 (바인 금액 ÷ 스타팅 칩)
    function wonPerChip() {
        const startingChips = Number(startingChipsInput.value);
        return startingChips > 0 ? (Number(buyInAmountInput.value) || 0) / startingChips : 0;
    }

    function updateTotals() {
        let totalCount = 0;
        players.forEach(player => {
            totalCount += player.buyInCount;
        });
        const totalFee = totalCount * (Number(buyInAmountInput.value) || 0);
        totalBuyInCountSpanA.textContent = totalCount;
        totalBuyInFeeSpanA.textContent = `₩${totalFee.toLocaleString()}`;
    }

    function initialRenderA() {
        playerListA.innerHTML = '';
        players.forEach((player, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${index + 1}</td>
                <td><input type="text" class="player-name" data-id="${index}" value="${esc(player.name)}"></td>
                <td><span class="buy-in-count" data-id="${index}">${player.buyInCount}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-minus" data-id="${index}">-1</button>
                        <button class="btn btn-plus" data-id="${index}">+1</button>
                        <button class="btn btn-reset" data-id="${index}">리셋</button>
                    </div>
                </td>
            `;
            playerListA.appendChild(row);
        });
    }

    // ## 3. 이벤트 처리
    
    // [NEW: 확률계산기 버튼 클릭 이벤트]
    if (floatingCalcBtn) {
        floatingCalcBtn.addEventListener('click', () => {
            // 줄바꿈이 포함된 경고창 띄우기
            showConfirm('새로운 창이 열립니다. 이동하시겠습니까?\n(게임 기록은 유지됩니다)', () => {
                window.open('https://runnerrunner.co.kr/calc', '_blank');
            });
        });
    }

    // -1000/-100/+100/+1000 버튼: 옆 입력칸 값을 바꾸고 입력한 것처럼 알린다 (0 밑으로는 안 내려감)
    document.querySelectorAll('.input-with-buttons').forEach(group => {
        group.addEventListener('click', (e) => {
            const step = Number(e.target.dataset.step);
            if (!step) return;
            const input = group.querySelector('input');
            input.value = Math.max(0, (Number(input.value) || 0) + step);
            input.dispatchEvent(new Event('input'));
        });
    });
    buyInAmountInput.addEventListener('input', () => {
        isDirty = true;
        updateStartingChips();
        updateTotals();
    });
    startingChipsInput.addEventListener('input', () => {
        isDirty = true;
        chipsEdited = true;
    });

    playerListA.addEventListener('change', (e) => {
        if (e.target.classList.contains('player-name')) {
            isDirty = true;
            const id = e.target.dataset.id;
            const name = e.target.value.trim();
            players[id].name = name;
            if (name && players[id].buyInCount === 0) {
                players[id].buyInCount = 1;
                const countSpan = document.querySelector(`.buy-in-count[data-id="${id}"]`);
                if (countSpan) countSpan.textContent = '1';
                updateTotals();
            }
        }
    });

    // +1, -1 각각 참가자별 마지막으로 누른 시각. 30초 안에 같은 사람의 같은 버튼은 확인창 없이 바로 반영
    const lastChangeAt = { 1: {}, '-1': {} };

    function changeBuyIn(id, delta) {
        const targetPlayer = players[id];
        targetPlayer.buyInCount = Math.max(0, targetPlayer.buyInCount + delta);
        lastChangeAt[delta][id] = Date.now();
        isDirty = true;
        document.querySelector(`.buy-in-count[data-id="${id}"]`).textContent = targetPlayer.buyInCount;
        updateTotals();
        if (delta > 0 && targetPlayer.buyInCount === 5) alert('너무 많이 박으시네요. 자제하세요!');
        if (delta > 0 && targetPlayer.buyInCount === 10) alert(`${targetPlayer.name || '이 분'}을 말리세요!!`);
    }

    function confirmBuyIn(id, delta) {
        if (Date.now() - (lastChangeAt[delta][id] || 0) < 30000) return changeBuyIn(id, delta);
        const who = players[id].name || `${Number(id) + 1}번`;
        showConfirm(`${who} 님의 바이인을 ${delta > 0 ? '추가' : '취소'}할까요?`, () => changeBuyIn(id, delta));
    }

    playerListA.addEventListener('click', (e) => {
        const id = e.target.dataset.id;
        if (!id) return;
        const nameInput = document.querySelector(`.player-name[data-id="${id}"]`);
        if (nameInput) players[id].name = nameInput.value;
        const targetPlayer = players[id];
        if (!targetPlayer) return;
        let countChanged = false;
        if (e.target.classList.contains('btn-plus')) {
            confirmBuyIn(id, 1);
        } else if (e.target.classList.contains('btn-minus')) {
            if (targetPlayer.buyInCount > 0) confirmBuyIn(id, -1);
        } else if (e.target.classList.contains('btn-reset')) {
            if (confirm('정말 0으로 초기화 하시겠습니까?')) {
                targetPlayer.buyInCount = 0;
                countChanged = true;
            }
        }
        if (countChanged) {
            isDirty = true;
            const countSpan = document.querySelector(`.buy-in-count[data-id="${id}"]`);
            if (countSpan) countSpan.textContent = targetPlayer.buyInCount;
            updateTotals();
        }
    });
    
    // 내가 직접 저장한 가장 최근 게임. 공유받은 기록(다른 테이블)은 뺀다
    function findLastOwnGame() {
        const allGames = JSON.parse(localStorage.getItem('holdemGames')) || [];
        return allGames
            .filter(g => !g.imported && !String(g.name).startsWith('[복사됨]'))
            .sort((a, b) => b.id - a.id)[0];
    }

    function loadLastGame(lastGame) {
        isDirty = true;
        if (lastGame.buyInAmount) buyInAmountInput.value = lastGame.buyInAmount;
        // 스타팅 칩이 없는 예전 기록이면 x10 자동 따라가기를 유지
        chipsEdited = !!lastGame.startingChips;
        if (chipsEdited) startingChipsInput.value = lastGame.startingChips;
        updateStartingChips();
        for (let i = 0; i < 12; i++) {
            if (lastGame.players[i] && lastGame.players[i].name) {
                players[i].name = lastGame.players[i].name;
                players[i].buyInCount = 1;
            } else {
                players[i].name = '';
                players[i].buyInCount = 0;
            }
        }
        initialRenderA();
        updateTotals();
    }

    loadPlayersButton.addEventListener('click', () => {
        const lastGame = findLastOwnGame();
        if (!lastGame) {
            alert('불러올 지난 게임 기록이 없습니다.');
            return;
        }
        if (confirm('직전 게임의 참가자·바인 금액·스타팅 칩을 불러오시겠습니까? 현재 입력된 내용은 덮어씌워집니다.')) loadLastGame(lastGame);
    });

    // --- B페이지 및 저장 관련 로직 ---
    goToBButton.addEventListener('click', () => {
        if (!(Number(startingChipsInput.value) > 0)) { alert('스타팅 칩을 입력해주세요.'); return; }
        const nameInputs = document.querySelectorAll('.player-name');
        nameInputs.forEach((input, index) => {
            players[index].name = input.value.trim();
        });
        if (confirm('게임을 종료하고 칩 정산으로 넘어가시겠습니까?')) {
            pageA.style.display = 'none';
            pageB.style.display = 'block';
            renderB();
        }
    });

    backToAButton.addEventListener('click', () => {
        pageB.style.display = 'none';
        pageA.style.display = 'block';
    });

    function renderB() {
        const buyIn = Number(buyInAmountInput.value) || 0;
        document.getElementById('chip-ratio').textContent = buyIn > 0
            ? `100원당 ${((Number(startingChipsInput.value) || 0) / buyIn * 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}칩으로 계산`
            : '';
        const summaryTotalChips = document.getElementById('summary-total-chips');
        const summaryBuyInCount = document.getElementById('summary-buy-in-count');
        const summaryBuyInFee = document.getElementById('summary-buy-in-fee');
        const totalCheckText = document.getElementById('total-check-text');
        
        playerListB.innerHTML = '';
        let totalChips = 0;
        let totalBuyInForB = 0;
        const buyInAmount = Number(buyInAmountInput.value) || 0;
        players.forEach((player) => {
            if (!player.name) return;
            player.prize = Math.round(player.chips * wonPerChip() - player.buyInCount * buyInAmount);
            totalChips += player.chips;
            totalBuyInForB += player.buyInCount;
            const row = document.createElement('tr');
            const prizeClass = player.prize > 0 ? 'prize-plus' : (player.prize < 0 ? 'prize-minus' : '');
            row.innerHTML = `<td>${esc(player.name)}</td><td>${player.buyInCount}</td><td><input type="number" class="chip-input" data-id="${player.id}" value="${player.chips}"></td><td class="${prizeClass}">₩${player.prize.toLocaleString()}</td>`;
            playerListB.appendChild(row);
        });
        
        const totalFeeForB = totalBuyInForB * buyInAmount;
        summaryTotalChips.textContent = totalChips.toLocaleString();
        summaryBuyInCount.textContent = totalBuyInForB;
        summaryBuyInFee.textContent = `₩${totalFeeForB.toLocaleString()}`;

        const discrepancy = totalBuyInForB * (Number(startingChipsInput.value) || 0) - totalChips;
        if (discrepancy > 0) {
            totalCheckText.innerHTML = `※${discrepancy.toLocaleString()}칩 만큼 칩을 <strong class="prize-minus">'덜'</strong> 셌어요!※`;
            totalCheckText.style.display = 'block';
        } else if (discrepancy < 0) {
            const absoluteDiff = Math.abs(discrepancy);
            totalCheckText.innerHTML = `※${absoluteDiff.toLocaleString()}칩 만큼 칩을 <strong class="prize-plus">'더'</strong> 셌어요!※`;
            totalCheckText.style.display = 'block';
        } else {
            totalCheckText.style.display = 'none';
        }
    }

    playerListB.addEventListener('change', (e) => {
        if (e.target.classList.contains('chip-input')) {
            isDirty = true;
            const id = e.target.dataset.id;
            const playerToUpdate = players.find(p => p.id == id);
            if(playerToUpdate) {
                playerToUpdate.chips = Number(e.target.value) || 0;
                renderB();
            }
        }
    });

    saveGameButton.addEventListener('click', () => {
        if (!gameNameInput.value) { alert('게임 이름을 입력해주세요.'); return; }
        isDirty = false;
        let allGames = JSON.parse(localStorage.getItem('holdemGames')) || [];
        const currentPlayersData = players.filter(p => p.name).map(p => ({
            id: p.id, name: p.name, buyInCount: p.buyInCount, chips: p.chips, prize: p.prize
        }));
        if (gameIdToUpdate) {
            const gameIndex = allGames.findIndex(game => String(game.id) === String(gameIdToUpdate));
            if (gameIndex > -1) {
                allGames[gameIndex].name = gameNameInput.value;
                allGames[gameIndex].buyInAmount = Number(buyInAmountInput.value);
                allGames[gameIndex].startingChips = Number(startingChipsInput.value);
                allGames[gameIndex].players = currentPlayersData;
            }
        } else {
            const newGame = {
                id: Date.now(), name: gameNameInput.value,
                buyInAmount: Number(buyInAmountInput.value),
                startingChips: Number(startingChipsInput.value),
                players: currentPlayersData
            };
            allGames.push(newGame);
        }
        localStorage.setItem('holdemGames', JSON.stringify(allGames));
        alert('게임 결과가 저장되었습니다!');
        window.location.href = 'index.html';
    });

    // ## 4. 초기화 로직
    const gameToViewJSON = sessionStorage.getItem('gameToView');
    if (gameToViewJSON) {
        const gameData = JSON.parse(gameToViewJSON);
        gameIdToUpdate = gameData.id;
        gameNameInput.value = gameData.name;
        buyInAmountInput.value = gameData.buyInAmount || 5000;
        // 예전 기록엔 스타팅 칩이 없어서, 그때 규칙(바인 금액 x10)으로 채운다
        startingChipsInput.value = gameData.startingChips || Number(buyInAmountInput.value) * 10;
        chipsEdited = true;
        const loadedPlayers = gameData.players.map((p, index) => ({
            id: index, name: p.name || '', buyInCount: p.buyInCount || 0,
            chips: p.chips || 0, prize: p.prize || 0
        }));
        players = loadedPlayers;
        const needed = 12 - players.length;
        for (let i = 0; i < needed; i++) {
            players.push({ id: players.length, name: '', buyInCount: 0, chips: 0, prize: 0 });
        }
        sessionStorage.removeItem('gameToView');
        pageA.style.display = 'none';
        pageB.style.display = 'block';
        backToAButton.style.display = 'none';
        renderB();
    } else {
        for (let i = 0; i < 12; i++) {
            players.push({ id: i, name: '', buyInCount: 0, chips: 0, prize: 0 });
        }
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        gameNameInput.value = `${month}월${day}일 ${hours}:${minutes} 링게임`;
    }
    updateStartingChips();
    initialRenderA();
    updateTotals();

    // 새 게임인데 12시간 안에 저장한 게임이 있으면 이어서 불러올지 묻는다 (자정 넘겨 치는 경우 때문에 '오늘' 대신 12시간)
    if (!gameIdToUpdate) {
        const lastGame = findLastOwnGame();
        if (lastGame && Date.now() - lastGame.id < 12 * 60 * 60 * 1000) {
            showConfirm('이전 게임의 참가자와 바인 금액:스타팅 칩을 불러올까요?', () => loadLastGame(lastGame));
        }
    }
    
    // ## 5. 페이지 이탈 방지 경고창
    window.addEventListener('beforeunload', (event) => {
        if (isDirty) {
            event.preventDefault();
            event.returnValue = '';
        }
    });
});