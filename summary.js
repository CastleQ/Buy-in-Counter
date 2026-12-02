document.addEventListener('DOMContentLoaded', () => {
    // ## 1. 데이터 불러오기
    
    const selectedGameIds = JSON.parse(sessionStorage.getItem('selectedGameIds'));
    const allGames = JSON.parse(localStorage.getItem('holdemGames')) || [];
    const finalSummaryTableBody = document.querySelector('#final-summary-table tbody');

    if (!selectedGameIds || selectedGameIds.length === 0) {
        // === 'colspan'을 2에서 3으로 수정 ===
        finalSummaryTableBody.innerHTML = '<tr><td colspan="3">홈페이지에서 정산할 게임을 선택해주세요.</td></tr>';
        // ================================
        return;
    }

    // ## 2. 데이터 계산하기

    const selectedGames = allGames.filter(game => selectedGameIds.includes(String(game.id)));

    // === 'finalTally' 객체 구조 변경 (prize와 buyIns를 함께 저장) ===
    const finalTally = {};

    selectedGames.forEach(game => {
        game.players.forEach(player => {
            player.name = String(player.name).trim(); // 예전 기록의 "철수 " 같은 끝 공백도 같은 사람으로 합친다
            if (!finalTally[player.name]) {
                // 'prize'와 'buyIns'를 0으로 초기화
                finalTally[player.name] = { prize: 0, buyIns: 0 };
            }
            // prize와 buyInCount를 각각 합산
            finalTally[player.name].prize += player.prize;
            // (이전 데이터에 buyInCount가 없을 경우를 대비해 || 0 추가)
            finalTally[player.name].buyIns += player.buyInCount || 0;
        });
    });
    // ==========================================================

    // ## 3. 계산 결과 화면에 그리기

    finalSummaryTableBody.innerHTML = ''; 

    for (const playerName in finalTally) {
        // === 'playerData'에서 값 분리 ===
        const playerData = finalTally[playerName];
        const totalPrize = playerData.prize;
        const totalBuyIns = playerData.buyIns;
        // ================================

        const prizeClass = totalPrize > 0 ? 'prize-plus' : (totalPrize < 0 ? 'prize-minus' : '');
        
        const row = document.createElement('tr');
        
        // === 'totalBuyIns' 열을 표에 추가 ===
        row.innerHTML = `
            <td>${esc(playerName)}</td>
            <td>${totalBuyIns}</td>
            <td class="${prizeClass}">₩${totalPrize.toLocaleString()}</td>
        `;
        // ==================================
        
        finalSummaryTableBody.appendChild(row);
    }

    sessionStorage.removeItem('selectedGameIds');
});
