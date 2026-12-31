document.addEventListener('DOMContentLoaded', () => {
    // ## 1. HTML 요소 가져오기
    const gameListDiv = document.getElementById('game-list');
    const calculateButton = document.getElementById('calculate-button');
    // [NEW: 일괄 삭제 및 가져오기 버튼 요소 추가]
    const deleteSelectedButton = document.getElementById('delete-selected-button');
    const selectAllButton = document.getElementById('select-all-button');
    const importGameButton = document.getElementById('import-game-button');
    // [NEW: 확률계산기 플로팅 버튼 요소 추가]
    const floatingCalcBtn = document.getElementById('floating-calc-btn');

    // [NEW: 커스텀 모달 및 메시지 관련 요소 추가]
    const modal = document.getElementById('custom-modal');
    const modalMessage = document.getElementById('modal-message');
    const messageBox = document.getElementById('message-box');

    let allGames = JSON.parse(localStorage.getItem('holdemGames')) || [];

    // ## 2. [NEW] 유틸리티 함수 (알림 및 확인창)
    
    // 하단 알림창 출력
    function showMessage(msg) {
        if (!messageBox) return;
        messageBox.textContent = msg;
        messageBox.style.display = 'block';
        setTimeout(() => { messageBox.style.display = 'none'; }, 2000);
    }

    // 커스텀 컨펌 모달 제어
    function showConfirm(msg, onConfirm) {
        if (!modal) return;
        modalMessage.textContent = msg;
        modal.style.display = 'flex';
        
        // 이벤트 중복 방지를 위한 버튼 복제 교체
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

    // 업데이트 안내: '이제 그만보기'를 체크하고 닫을 때까지 홈에 올 때마다 뜬다. 다음 업데이트 땐 index.html 문구와 이 값을 같이 바꾼다
    const UPDATE_NOTICE = '2026-12-11b';
    const updateModal = document.getElementById('update-modal');
    let seenNotice = null;
    try { seenNotice = localStorage.getItem('updateNoticeSeen'); } catch (e) {}
    if (updateModal && seenNotice !== UPDATE_NOTICE) {
        updateModal.style.display = 'flex';
        document.getElementById('update-modal-close').onclick = () => {
            updateModal.style.display = 'none';
            if (!document.getElementById('update-modal-dismiss').checked) return;
            try { localStorage.setItem('updateNoticeSeen', UPDATE_NOTICE); } catch (e) {}
        };
    }

    function allChecked() {
        return !gameListDiv.querySelector('.game-checkbox:not(:checked)');
    }

    // 체크 상태에 맞춰 줄 표시와 '전체 선택/해제' 글자를 맞춘다
    function syncChecks() {
        gameListDiv.querySelectorAll('.game-checkbox').forEach(cb => {
            cb.closest('.game-item').classList.toggle('is-checked', cb.checked);
        });
        selectAllButton.textContent = allChecked() ? '전체 해제' : '전체 선택';
    }

    // ## 3. 게임 리스트 렌더링 함수
    function renderGameList() {
        if (allGames.length === 0) {
            gameListDiv.innerHTML = '<p>아직 기록된 게임이 없습니다.</p>';
            calculateButton.style.display = 'none';
            // [NEW: 기록 없을 때 일괄 삭제 버튼 숨김]
            if (deleteSelectedButton) deleteSelectedButton.style.display = 'none';
            selectAllButton.style.display = 'none';
            return;
        }

        allGames.sort((a, b) => b.id - a.id);
        gameListDiv.innerHTML = '';
        allGames.forEach(game => {
            const gameItem = document.createElement('div');
            gameItem.className = 'game-item';
            const gameDate = new Date(game.id).toLocaleString();
            gameItem.innerHTML = `
                <input type="checkbox" class="game-checkbox" data-game-id="${game.id}">
                <div class="game-info">
                    <strong>${esc(game.name)}</strong>
                    <div class="game-date">${gameDate}</div>
                </div>
                <!-- [NEW: 개별 항목에 공유 버튼 추가] -->
                <button class="share-button" data-game-id="${game.id}">공유</button>
                <button class="view-button" data-game-id="${game.id}">보기</button>
                <button class="delete-button" data-game-id="${game.id}">삭제</button>
            `;
            gameListDiv.appendChild(gameItem);
        });

        // [NEW: 기록 있으면 버튼들 노출]
        calculateButton.style.display = 'block';
        if (deleteSelectedButton) deleteSelectedButton.style.display = 'block';
        selectAllButton.style.display = 'block';
        syncChecks();
    }

    // ## 4. 이벤트 처리 (위임 방식)
    gameListDiv.addEventListener('click', (e) => {
        const gameId = e.target.dataset.gameId;
        if (!gameId) return;

        // [NEW: 공유 버튼 클릭 시 데이터 복사 로직 추가]
        if (e.target.classList.contains('share-button')) {
            const gameToShare = allGames.find(game => String(game.id) === gameId);
            if (gameToShare) {
                try {
                    // 한글 깨짐 방지 처리 포함된 Base64 인코딩
                    const jsonStr = JSON.stringify(gameToShare);
                    const base64Code = btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (match, p1) => {
                        return String.fromCharCode('0x' + p1);
                    }));
                    
                    const tempInput = document.createElement('textarea');
                    tempInput.value = base64Code;
                    document.body.appendChild(tempInput);
                    tempInput.select();
                    const copied = document.execCommand('copy'); // iFrame 호환을 위한 execCommand 사용
                    document.body.removeChild(tempInput);

                    // 복사가 막힌 브라우저(아이폰 사파리 등)에서는 코드를 직접 보여줘 손으로 복사하게 한다
                    if (copied) showMessage('공유 코드가 복사되었습니다!');
                    else prompt('아래 코드를 길게 눌러 복사하세요.', base64Code);
                } catch (err) {
                    showMessage('공유 코드 생성 실패');
                }
            }
        }

        // 보기 버튼 눌렀을 때
        if (e.target.classList.contains('view-button')) {
            const gameToView = allGames.find(game => String(game.id) === gameId);
            if (gameToView) {
                sessionStorage.setItem('gameToView', JSON.stringify(gameToView));
                window.location.href = 'game.html';
            }
        }

        // 삭제 버튼을 눌렀을 때 (개별 삭제)
        if (e.target.classList.contains('delete-button')) {
            // [수정: confirm 대신 커스텀 모달 사용]
            showConfirm('정말로 이 게임 기록을 삭제하시겠습니까?', () => {
                allGames = allGames.filter(game => String(game.id) !== gameId);
                localStorage.setItem('holdemGames', JSON.stringify(allGames));
                renderGameList();
                showMessage('삭제되었습니다.');
            });
        }
    });

    // [NEW: 일괄 삭제 버튼 클릭 이벤트 추가]
    if (deleteSelectedButton) {
        deleteSelectedButton.addEventListener('click', () => {
            const selectedCheckboxes = document.querySelectorAll('#game-list input[type="checkbox"]:checked');
            if (selectedCheckboxes.length === 0) {
                showMessage('삭제할 게임을 선택해주세요.');
                return;
            }

            showConfirm(`선택한 ${selectedCheckboxes.length}개의 기록을 모두 삭제하시겠습니까?`, () => {
                const selectedIds = Array.from(selectedCheckboxes).map(cb => cb.dataset.gameId);
                allGames = allGames.filter(game => !selectedIds.includes(String(game.id)));
                localStorage.setItem('holdemGames', JSON.stringify(allGames));
                renderGameList();
                showMessage('일괄 삭제되었습니다.');
            });
        });
    }

    // [NEW: 공유받은 게임 가져오기 버튼 클릭 이벤트 추가]
    if (importGameButton) {
        importGameButton.addEventListener('click', () => {
            const code = prompt('공유받은 코드를 여기에 붙여넣어 주세요.');
            if (!code) return;

            try {
                // Base64 디코딩 및 한글 복원
                const decodedStr = decodeURIComponent(Array.prototype.map.call(atob(code.trim()), (c) => {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                }).join(''));
                
                const g = JSON.parse(decodedStr);
                if (!g.name || !Array.isArray(g.players) || !Number.isFinite(Number(g.id))) throw new Error();

                // 남이 만든 데이터라 필요한 칸만, 글자는 글자로·숫자는 숫자로 다시 만든다
                const importedGame = {
                    id: Number(g.id), // 원래 번호(=게임 날짜)를 유지해야 두 번 가져오기를 막을 수 있다
                    name: '[복사됨] ' + String(g.name),
                    imported: true,
                    buyInAmount: Number(g.buyInAmount) || 0,
                    startingChips: Number(g.startingChips) || 0,
                    players: g.players.map((p, i) => ({
                        id: i, name: String(p.name ?? '').trim(),
                        buyInCount: Number(p.buyInCount) || 0, chips: Number(p.chips) || 0, prize: Number(p.prize) || 0
                    }))
                };
                if (allGames.some(game => String(game.id) === String(importedGame.id))) {
                    showMessage('이미 가져온 기록입니다.');
                    return;
                }

                allGames.push(importedGame);
                localStorage.setItem('holdemGames', JSON.stringify(allGames));
                showMessage('기록을 가져왔습니다!');
                renderGameList();
            } catch (err) {
                alert('올바르지 않은 공유 코드입니다.');
            }
        });
    }

    // [NEW: 확률계산기 플로팅 버튼 클릭 이벤트 추가]
    if (floatingCalcBtn) {
        floatingCalcBtn.addEventListener('click', () => {
            // 기존 커스텀 모달을 재활용하여 확인창 띄우기
            showConfirm('새로운 창이 열립니다. 이동하시겠습니까?', () => {
                // 확인 시 러너러너 확률계산기 링크를 새 탭으로 열기
                window.open('https://runnerrunner.co.kr/calc', '_blank');
            });
        });
    }

    gameListDiv.addEventListener('change', syncChecks);
    // 뒤로 가기로 돌아오면 브라우저가 체크만 되살리므로 화면을 다시 맞춘다
    window.addEventListener('pageshow', syncChecks);

    selectAllButton.addEventListener('click', () => {
        const check = !allChecked();
        gameListDiv.querySelectorAll('.game-checkbox').forEach(cb => { cb.checked = check; });
        syncChecks();
    });

    calculateButton.addEventListener('click', () => {
        const selectedCheckboxes = document.querySelectorAll('#game-list input[type="checkbox"]:checked');
        if (selectedCheckboxes.length === 0) {
            // [수정: alert 대신 커스텀 메시지 사용]
            showMessage('정산할 게임을 하나 이상 선택해주세요.');
            return;
        }
        const selectedGameIds = [];
        selectedCheckboxes.forEach(checkbox => {
            selectedGameIds.push(checkbox.dataset.gameId);
        });
        sessionStorage.setItem('selectedGameIds', JSON.stringify(selectedGameIds));
        window.location.href = 'summary.html';
    });

    renderGameList();
});