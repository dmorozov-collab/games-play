/* Острова знаний — «Захват архипелага» (соревнования, без сервера).
   Поле 5×5 из островов-тем. Ты начинаешь в левом нижнем углу, соперник с Арены — в правом верхнем.
   Ходите по очереди: выбираешь остров рядом со своими (по стороне), отвечаешь на вопрос его уровня —
   верно, и остров твой. Чужой остров отбить можно вопросом на уровень сложнее. Центр — сокровище (5 очков).
   10 ходов у каждого, побеждает тот, у кого больше очков. Победа открывает следующего соперника.
   Использует window.ISL (app.js) и window.Compete.kit (compete.js). Прогресс: state.conqRank, conqWins, conqGames. */
(function () {
  'use strict';
  const I = window.ISL;
  if (!I || !window.Compete || !window.Compete.kit) return;
  const K = window.Compete.kit;
  const { $, esc, shuffle, sky, show } = I;
  const S = () => I.state;
  const N = 5, TURNS = 10, SEC = 15;
  const ME = 1, BOT = 2;
  const MY_BASE = [N - 1, 0], BOT_BASE = [0, N - 1];

  // ---------- переводы строк этого режима ----------
  const TR = {
    en: {
      'Захват архипелага': 'Island Conquest', 'Соперник': 'Rival', 'побед': 'wins',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': 'A board of 25 topic islands. You start in the bottom-left corner, your rival in the top-right. Take turns: pick an island <b>next to yours</b> and answer a question. Right answer, the island is yours.',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': 'The closer to the center, the harder the question and the more the island is worth. The center is the <b>treasure</b>, 5 points. You can take a rival’s island, but the question is one level harder.',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': '10 moves each; the higher score wins. A win unlocks the next rival.',
      'В бой!': 'Fight!', 'Твой ход: выбери остров рядом со своими': 'Your move: pick an island next to yours',
      'Ход': 'Move', 'Ты': 'You', 'Тебе некуда ходить, ход пропущен': 'No island to take, move skipped',
      'Верно! Остров твой': 'Right! The island is yours', 'Время вышло. ': 'Time’s up. ', 'Правильно: ': 'Correct: ',
      'захватил(а)': 'took', 'отбил(а) у тебя': 'took from you', 'не смог(ла) взять': 'failed to take',
      'Дальше': 'Next', 'Победа!': 'Victory!', 'Поражение': 'Defeat', 'Ничья': 'Draw',
      'очков': 'points', 'островов': 'islands', 'опыта': 'XP', 'Следующий соперник открыт: ': 'Next rival unlocked: ',
      'Ты победил(а) всех соперников!': 'You have beaten every rival!', 'Реванш': 'Rematch', 'Готово': 'Done',
      'Партия будет засчитана как поражение.': 'The game will count as a defeat.', 'Сокровище': 'Treasure',
      'Завоеватель': 'Conqueror', 'Выиграй «Захват архипелага»': 'Win an Island Conquest game',
      'Властелин архипелага': 'Lord of the Archipelago', 'Победи всех 7 соперников в «Захвате архипелага»': 'Beat all 7 rivals in Island Conquest',
      'поле 5×5 против соперника': '5×5 board against a rival', 'соперник': 'rival', 'из': 'of',
    },
    es: {
      'Захват архипелага': 'Conquista del archipiélago', 'Соперник': 'Rival', 'побед': 'victorias',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': 'Un tablero de 25 islas temáticas. Empiezas en la esquina inferior izquierda; tu rival, en la superior derecha. Jugáis por turnos: elige una isla <b>junto a las tuyas</b> y responde una pregunta. Si aciertas, la isla es tuya.',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': 'Cuanto más cerca del centro, más difícil la pregunta y más vale la isla. El centro es el <b>tesoro</b>, 5 puntos. Puedes quitarle una isla al rival, pero la pregunta será un nivel más difícil.',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': '10 turnos cada uno; gana quien tenga más puntos. Cada victoria desbloquea al siguiente rival.',
      'В бой!': '¡A luchar!', 'Твой ход: выбери остров рядом со своими': 'Tu turno: elige una isla junto a las tuyas',
      'Ход': 'Turno', 'Ты': 'Tú', 'Тебе некуда ходить, ход пропущен': 'No hay isla disponible, pierdes el turno',
      'Верно! Остров твой': '¡Correcto! La isla es tuya', 'Время вышло. ': 'Se acabó el tiempo. ', 'Правильно: ': 'Respuesta: ',
      'захватил(а)': 'conquistó', 'отбил(а) у тебя': 'te quitó', 'не смог(ла) взять': 'no logró conquistar',
      'Дальше': 'Seguir', 'Победа!': '¡Victoria!', 'Поражение': 'Derrota', 'Ничья': 'Empate',
      'очков': 'puntos', 'островов': 'islas', 'опыта': 'XP', 'Следующий соперник открыт: ': 'Nuevo rival desbloqueado: ',
      'Ты победил(а) всех соперников!': '¡Has vencido a todos los rivales!', 'Реванш': 'Revancha', 'Готово': 'Listo',
      'Партия будет засчитана как поражение.': 'La partida contará como derrota.', 'Сокровище': 'Tesoro',
      'Завоеватель': 'Conquistador', 'Выиграй «Захват архипелага»': 'Gana una Conquista del archipiélago',
      'Властелин архипелага': 'Señor del archipiélago', 'Победи всех 7 соперников в «Захвате архипелага»': 'Vence a los 7 rivales en la Conquista del archipiélago',
      'поле 5×5 против соперника': 'tablero 5×5 contra un rival', 'соперник': 'rival', 'из': 'de',
    },
    pt: {
      'Захват архипелага': 'Conquista do arquipélago', 'Соперник': 'Rival', 'побед': 'vitórias',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': 'Um tabuleiro de 25 ilhas temáticas. Você começa no canto inferior esquerdo; o rival, no superior direito. Vocês jogam em turnos: escolha uma ilha <b>ao lado das suas</b> e responda a uma pergunta. Acertou, a ilha é sua.',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': 'Quanto mais perto do centro, mais difícil a pergunta e mais vale a ilha. O centro é o <b>tesouro</b>, 5 pontos. Dá para tomar uma ilha do rival, mas a pergunta fica um nível mais difícil.',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': '10 jogadas para cada um; vence quem tiver mais pontos. Cada vitória libera o próximo rival.',
      'В бой!': 'À luta!', 'Твой ход: выбери остров рядом со своими': 'Sua vez: escolha uma ilha ao lado das suas',
      'Ход': 'Jogada', 'Ты': 'Você', 'Тебе некуда ходить, ход пропущен': 'Nenhuma ilha disponível, vez perdida',
      'Верно! Остров твой': 'Certo! A ilha é sua', 'Время вышло. ': 'O tempo acabou. ', 'Правильно: ': 'Resposta: ',
      'захватил(а)': 'conquistou', 'отбил(а) у тебя': 'tomou de você', 'не смог(ла) взять': 'não conseguiu conquistar',
      'Дальше': 'Continuar', 'Победа!': 'Vitória!', 'Поражение': 'Derrota', 'Ничья': 'Empate',
      'очков': 'pontos', 'островов': 'ilhas', 'опыта': 'XP', 'Следующий соперник открыт: ': 'Próximo rival liberado: ',
      'Ты победил(а) всех соперников!': 'Você venceu todos os rivais!', 'Реванш': 'Revanche', 'Готово': 'Pronto',
      'Партия будет засчитана как поражение.': 'A partida contará como derrota.', 'Сокровище': 'Tesouro',
      'Завоеватель': 'Conquistador', 'Выиграй «Захват архипелага»': 'Vença uma Conquista do arquipélago',
      'Властелин архипелага': 'Senhor do arquipélago', 'Победи всех 7 соперников в «Захвате архипелага»': 'Vença os 7 rivais na Conquista do arquipélago',
      'поле 5×5 против соперника': 'tabuleiro 5×5 contra um rival', 'соперник': 'rival', 'из': 'de',
    },
    de: {
      'Захват архипелага': 'Inseleroberung', 'Соперник': 'Gegner', 'побед': 'Siege',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': 'Ein Feld aus 25 Themeninseln. Du startest unten links, dein Gegner oben rechts. Ihr zieht abwechselnd: Wähle eine Insel <b>neben deinen</b> und beantworte eine Frage. Richtig – die Insel gehört dir.',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': 'Je näher an der Mitte, desto schwerer die Frage und desto wertvoller die Insel. Die Mitte ist der <b>Schatz</b>, 5 Punkte. Gegnerische Inseln kannst du erobern, aber die Frage ist eine Stufe schwerer.',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': 'Je 10 Züge, wer mehr Punkte hat, gewinnt. Ein Sieg schaltet den nächsten Gegner frei.',
      'В бой!': 'Los geht’s!', 'Твой ход: выбери остров рядом со своими': 'Dein Zug: Wähle eine Insel neben deinen',
      'Ход': 'Zug', 'Ты': 'Du', 'Тебе некуда ходить, ход пропущен': 'Keine Insel frei, Zug verfällt',
      'Верно! Остров твой': 'Richtig! Die Insel gehört dir', 'Время вышло. ': 'Zeit abgelaufen. ', 'Правильно: ': 'Richtig wäre: ',
      'захватил(а)': 'eroberte', 'отбил(а) у тебя': 'nahm dir ab', 'не смог(ла) взять': 'scheiterte an',
      'Дальше': 'Weiter', 'Победа!': 'Sieg!', 'Поражение': 'Niederlage', 'Ничья': 'Unentschieden',
      'очков': 'Punkte', 'островов': 'Inseln', 'опыта': 'EP', 'Следующий соперник открыт: ': 'Nächster Gegner freigeschaltet: ',
      'Ты победил(а) всех соперников!': 'Du hast alle Gegner besiegt!', 'Реванш': 'Revanche', 'Готово': 'Fertig',
      'Партия будет засчитана как поражение.': 'Die Partie zählt als Niederlage.', 'Сокровище': 'Schatz',
      'Завоеватель': 'Eroberer', 'Выиграй «Захват архипелага»': 'Gewinne eine Inseleroberung',
      'Властелин архипелага': 'Herr des Archipels', 'Победи всех 7 соперников в «Захвате архипелага»': 'Besiege alle 7 Gegner in der Inseleroberung',
      'поле 5×5 против соперника': '5×5-Feld gegen einen Gegner', 'соперник': 'Gegner', 'из': 'von',
    },
    ja: {
      'Захват архипелага': '群島の征服',
      'Соперник': 'ライバル',
      'побед': '勝',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': '25のテーマの島が並ぶボード。あなたは左下、ライバルは右上からスタートします。交代で進み、<b>自分の島のとなり</b>の島を選んで問題に答えます。正解すれば、その島はあなたのものです。',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': '中央に近いほど問題は難しく、島の価値は高くなります。中央は<b>宝の島</b>で5点。ライバルの島もうばえますが、問題は1段階難しくなります。',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': 'それぞれ10ターン。点数の多いほうの勝ちです。勝つと次のライバルが登場します。',
      'В бой!': '勝負！',
      'Твой ход: выбери остров рядом со своими': 'あなたの番：自分の島のとなりを選ぼう',
      'Ход': 'ターン',
      'Ты': 'あなた',
      'Тебе некуда ходить, ход пропущен': '取れる島がないので、番をとばします',
      'Верно! Остров твой': '正解！島を手に入れました',
      'Время вышло. ': '時間切れ。',
      'Правильно: ': '正解：',
      'захватил(а)': 'が手に入れた島：',
      'отбил(а) у тебя': 'がうばった島：',
      'не смог(ла) взять': 'が失敗した島：',
      'Дальше': '次へ',
      'Победа!': '勝利！',
      'Поражение': '敗北',
      'Ничья': '引き分け',
      'очков': '点',
      'островов': '島',
      'опыта': 'XP',
      'Следующий соперник открыт: ': '次のライバルが登場：',
      'Ты победил(а) всех соперников!': 'ライバル全員に勝ちました！',
      'Реванш': 'もう一度勝負',
      'Готово': '完了',
      'Партия будет засчитана как поражение.': 'この対戦は負けになります。',
      'Сокровище': '宝の島',
      'Завоеватель': '征服者',
      'Выиграй «Захват архипелага»': '「群島の征服」で勝つ',
      'Властелин архипелага': '群島の支配者',
      'Победи всех 7 соперников в «Захвате архипелага»': '「群島の征服」で7人のライバル全員に勝つ',
      'поле 5×5 против соперника': 'ライバルと5×5のボードで勝負',
      'соперник': 'ライバル',
      'из': '/',
    },
    ko: {
      'Захват архипелага': '군도 정복',
      'Соперник': '라이벌',
      'побед': '승',
      'Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.': '25개 주제 섬이 놓인 보드예요. 나는 왼쪽 아래, 라이벌은 오른쪽 위에서 시작해요. 번갈아 가며 <b>내 섬 옆</b>의 섬을 골라 문제에 답하세요. 맞히면 그 섬은 내 것이 돼요.',
      'Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.': '가운데에 가까울수록 문제가 어렵고 섬의 가치도 높아요. 한가운데는 <b>보물섬</b>으로 5점이에요. 라이벌의 섬도 빼앗을 수 있지만 문제가 한 단계 어려워져요.',
      'По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.': '각자 10턴씩, 점수가 더 높은 쪽이 이겨요. 이기면 다음 라이벌이 열려요.',
      'В бой!': '승부!',
      'Твой ход: выбери остров рядом со своими': '내 차례: 내 섬 옆의 섬을 고르세요',
      'Ход': '턴',
      'Ты': '나',
      'Тебе некуда ходить, ход пропущен': '갈 수 있는 섬이 없어 차례를 넘겨요',
      'Верно! Остров твой': '정답! 섬을 차지했어요',
      'Время вышло. ': '시간 초과. ',
      'Правильно: ': '정답: ',
      'захватил(а)': '차지한 섬:',
      'отбил(а) у тебя': '빼앗은 내 섬:',
      'не смог(ла) взять': '놓친 섬:',
      'Дальше': '다음',
      'Победа!': '승리!',
      'Поражение': '패배',
      'Ничья': '무승부',
      'очков': '점',
      'островов': '섬',
      'опыта': 'XP',
      'Следующий соперник открыт: ': '새 라이벌 등장: ',
      'Ты победил(а) всех соперников!': '모든 라이벌을 이겼어요!',
      'Реванш': '다시 붙기',
      'Готово': '완료',
      'Партия будет засчитана как поражение.': '이 게임은 패배로 기록돼요.',
      'Сокровище': '보물섬',
      'Завоеватель': '정복자',
      'Выиграй «Захват архипелага»': '‘군도 정복’에서 이기기',
      'Властелин архипелага': '군도의 지배자',
      'Победи всех 7 соперников в «Захвате архипелага»': '‘군도 정복’에서 라이벌 7명 모두 이기기',
      'поле 5×5 против соперника': '라이벌과 5×5 보드 대결',
      'соперник': '라이벌',
      'из': '/',
    },
  };
  if (window.LANG && TR[window.LANG]) {
    const k = 'I18N_' + window.LANG.toUpperCase();
    window[k] = Object.assign({}, TR[window.LANG], window[k] || {});
  }

  // ---------- стили ----------
  const css = document.createElement('style');
  css.textContent = [
    '.cq-board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:10px}',
    '.cq-cell{position:relative;aspect-ratio:1;border-radius:14px;border:2px solid var(--edge,#d9c7a3);background:var(--paper2,#f3ead8);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;line-height:1;padding:0;cursor:default;color:#3b2a14}',
    '.cq-cell small{font-size:11px;font-weight:900;margin-top:3px;opacity:.75}',
    '.cq-cell.lv2{background:#efe2c4}.cq-cell.lv3{background:#e9d3a6}.cq-cell.lv4{background:linear-gradient(#f6cf63,#eab44a);border-color:#d39a33}',
    '.cq-cell.me{background:linear-gradient(#7cc6ff,#3d95e8);border-color:#2a74c4;color:#fff}',
    '.cq-cell.bot{background:linear-gradient(#ff9a8a,#e0594a);border-color:#b83a2d;color:#fff}',
    '.cq-cell.base::after{content:"🏰";position:absolute;top:-6px;right:-4px;font-size:14px}',
    '.cq-cell.can{cursor:pointer;box-shadow:0 0 0 3px #ffd54a,0 3px 0 #c58b2c;animation:cqPulse 1.2s ease-in-out infinite}',
    '.cq-cell.last{outline:3px dashed #3b2a14;outline-offset:1px}',
    '@keyframes cqPulse{50%{transform:scale(1.05)}}',
    '.cq-score{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:900;font-size:17px}',
    '.cq-score .m{color:#2a74c4}.cq-score .b{color:#b83a2d}',
    '.cq-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;font-size:13px;font-weight:700;margin:2px 8px 6px;opacity:.85}',
    '.cq-msg{min-height:22px;text-align:center;font-weight:700;font-size:15px;margin:4px 0}',
  ].join('\n');
  document.head.appendChild(css);

  // ---------- поле ----------
  const EMO = { flags: '🏳️', capitals: '🏛️', animals: '🦁', geo: '🗺️', space: '🔭', bigger: '⚖️', money: '💰', math: '➗', lit: '📚', hist: '📜', art: '🎨', science: '🔬', dino: '🦖', sport: '⚽', ocean: '🐋', body: '🫀', inv: '💡', cinema: '🎬', music: '🎵', cook: '🍲', myth: '⚡' };
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  function cellLv(r, c) {
    if (r === 2 && c === 2) return 4;
    const d = Math.min(dist([r, c], MY_BASE), dist([r, c], BOT_BASE));
    return d <= 1 ? 1 : d <= 3 ? 2 : 3;
  }
  const value = (cell) => (cell.lv === 4 ? 5 : cell.lv);
  const qLv = (cell) => Math.min(4, cell.lv + (cell.own ? 1 : 0));
  function decksOk() {
    const decks = (I.openDecks ? I.openDecks() : I.DECKS).filter((d) => I.LESSONS[d] && I.T[d]);
    return decks.filter((d) => [1, 2, 3].every((lv) => I.keysLv([d], lv, lv).length >= 1));
  }
  function newBoard() {
    let decks = shuffle(decksOk()).slice(0, 6);
    if (decks.length < 3) decks = shuffle(I.DECKS.filter((d) => I.LESSONS[d] && I.T[d])).slice(0, 6);
    const cells = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      cells.push({ r, c, lv: cellLv(r, c), deck: decks[(r * N + c + r) % decks.length], own: 0, base: false });
    }
    // темы вперемешку, но базы и сокровище на месте
    const ds = shuffle(cells.map((x) => x.deck)); cells.forEach((x, i) => (x.deck = ds[i]));
    const at = (p) => cells[p[0] * N + p[1]];
    Object.assign(at(MY_BASE), { own: ME, base: true });
    Object.assign(at(BOT_BASE), { own: BOT, base: true });
    return cells;
  }
  function moves(G, who) {
    const mine = G.cells.filter((x) => x.own === who);
    return G.cells.filter((x) => x.own !== who && !x.base && mine.some((m) => dist([m.r, m.c], [x.r, x.c]) === 1));
  }
  const score = (G, who) => G.cells.filter((x) => x.own === who).reduce((s, x) => s + value(x), 0);
  const count = (G, who) => G.cells.filter((x) => x.own === who).length;

  function rivalIdx() { return Math.min(I.RIVALS.length - 1, S().conqRank || 0); }
  const qt = (s) => { const q = (window.L10N && window.L10N.q) || ['«', '»']; return q[0] + esc(s) + q[1]; };
  function deckName(d) { return (I.ISL[d] && I.ISL[d].name) || ''; }

  function boardHtml(G, can) {
    return '<div class="card cq-board">' + G.cells.map((x, i) => '<button class="cq-cell lv' + x.lv + (x.own === ME ? ' me' : x.own === BOT ? ' bot' : '') + (x.base ? ' base' : '') + (can && can.includes(x) ? ' can' : '') + (G.last === x ? ' last' : '') + '" data-i="' + i + '"' + (I.TEST ? ' data-lv="' + x.lv + '"' : '') + ' title="' + esc(deckName(x.deck)) + '"' + (can && can.includes(x) ? '' : ' disabled') + '>' + (x.lv === 4 && !x.own ? '💎' : EMO[x.deck] || '❓') + '<small>' + value(x) + '</small></button>').join('') + '</div><div class="cq-legend">' + [...new Set(G.cells.map((x) => x.deck))].map((d) => '<span>' + (EMO[d] || '❓') + ' ' + esc(deckName(d)) + '</span>').join('') + '</div>';
  }
  function scoreHtml(G) {
    const R = G.rival;
    return '<div class="card cq-score"><span class="m">🦉 ' + esc(_t('Ты')) + ' ' + score(G, ME) + '</span><span>' + esc(_t('Ход')) + ' ' + Math.min(TURNS, G.turn + 1) + '/' + TURNS + '</span><span class="b">' + score(G, BOT) + ' ' + R.e + '</span></div>';
  }

  // ---------- экраны ----------
  function row() {
    const R = I.RIVALS[rivalIdx()];
    return ['conq', '🗺️', _t('Захват архипелага'), _t('поле 5×5 против соперника') + ' · ' + R.e + ' ' + (rivalIdx() + 1) + ' ' + _t('из') + ' ' + I.RIVALS.length];
  }
  function intro() {
    K.stopAll();
    const R = I.RIVALS[rivalIdx()];
    const scr = sky($('<div class="screen">' + K.topbar('<', K.titleBar('🗺️ ' + esc(_t('Захват архипелага')), '🏆 ' + (S().conqWins || 0))) +
      '<div class="arena-intro"><div class="card facts" style="font-size:15px">' + _t('Поле из 25 островов-тем. Ты начинаешь в левом нижнем углу, соперник — в правом верхнем. Ходите по очереди: выбери остров <b>рядом со своими</b> и ответь на вопрос. Верно — остров твой.') + '<br><br>' + _t('Чем ближе к центру, тем сложнее вопрос и дороже остров. Центр — <b>сокровище</b>, 5 очков. Чужой остров можно отбить, но вопрос будет на уровень сложнее.') + '<br><br>' + _t('По 10 ходов, побеждает тот, у кого больше очков. Победа открывает следующего соперника.') + '</div>' +
      '<div class="card vs"><div><img alt="" src="' + I.ART.owl + '"><b>' + esc(_t('Ты')) + '</b></div><div class="vsx">' + esc(_t('Соперник')) + ' ' + (rivalIdx() + 1) + '/' + I.RIVALS.length + '</div><div><span class="re">' + R.e + '</span><b>' + esc(R.name) + '</b></div></div>' +
      '<button class="btn primary">' + esc(_t('В бой!')) + '</button></div></div>'));
    scr.querySelector('.iconbtn').onclick = () => window.Compete.hub();
    scr.querySelector('.btn.primary').onclick = start;
    show(scr);
  }
  function start() {
    const G = { cells: newBoard(), turn: 0, rival: I.RIVALS[rivalIdx()], ri: rivalIdx(), used: new Set(), last: null, right: 0 };
    myTurn(G, '');
  }
  function quit(G) { K.confirmQuit(_t('Партия будет засчитана как поражение.'), () => end(G, true)); }
  function myTurn(G, msg) {
    K.stopAll();
    if (G.turn >= TURNS) return end(G);
    const can = moves(G, ME);
    const scr = sky($('<div class="screen">' + K.topbar('x', K.titleBar('🗺️ ' + esc(_t('Захват архипелага')))) + '<div class="arena-intro">' + scoreHtml(G) + '<div class="cq-msg">' + (msg || '') + '</div>' + boardHtml(G, can) + '<div class="sub">' + esc(can.length ? _t('Твой ход: выбери остров рядом со своими') : _t('Тебе некуда ходить, ход пропущен')) + '</div>' + (can.length ? '' : '<button class="btn primary">' + esc(_t('Дальше')) + '</button>') + '</div></div>'));
    scr.querySelector('.iconbtn').onclick = () => quit(G);
    if (!can.length) scr.querySelector('.btn.primary').onclick = () => botTurn(G);
    scr.querySelectorAll('.cq-cell.can').forEach((b) => (b.onclick = () => attack(G, G.cells[+b.dataset.i])));
    show(scr);
  }
  function attack(G, cell) {
    const lv = qLv(cell);
    const key = K.pickKeys([lv], [cell.deck], G.used)[0];
    const t = K.taskFor(key, lv >= 4);
    const top = '<div class="ladder-top"><span>' + (EMO[cell.deck] || '') + ' ' + esc(deckName(cell.deck)) + ' · ' + value(cell) + '</span><b>' + score(G, ME) + ' : ' + score(G, BOT) + '</b></div>';
    K.ask({ t, top, time: SEC, onQuit: (stop) => K.confirmQuit(_t('Партия будет засчитана как поражение.'), () => { stop(); end(G, true); }) }, (ok, ms, timeout, scr) => {
      if (ok) { cell.own = ME; G.right++; }
      G.last = cell;
      K.feedback(scr, ok, ok ? esc(_t('Верно! Остров твой')) + ' +' + value(cell) : (timeout ? esc(_t('Время вышло. ')) : '') + esc(_t('Правильно: ')) + '<b>' + esc(t.right) + '</b>');
      K.later(() => botTurn(G), ok ? 1100 : 2000);
    });
  }
  function botTurn(G) {
    const can = moves(G, BOT);
    const R = G.rival;
    let msg = '';
    if (can.length) {
      // соперник берёт самое ценное, охотнее отбивает твои острова и тянется к центру
      const pickScore = (x) => value(x) + (x.own === ME ? 1.5 : 0) - 0.3 * dist([x.r, x.c], [2, 2]) - 1.3 * (x.fail || 0) + Math.random() * 1.5;
      const target = can.slice().sort((a, b) => pickScore(b) - pickScore(a))[0];
      const p = Math.max(0.25, Math.min(0.95, R.p - 0.09 * (qLv(target) - 2)));
      const took = target.own === ME;
      G.last = target;
      if (Math.random() < p) {
        target.own = BOT;
        msg = R.e + ' ' + esc(R.name) + ' ' + esc(took ? _t('отбил(а) у тебя') : _t('захватил(а)')) + ' ' + qt(deckName(target.deck)) + ' +' + value(target);
      } else {
        target.fail = (target.fail || 0) + 1;
        msg = R.e + ' ' + esc(R.name) + ' ' + esc(_t('не смог(ла) взять')) + ' ' + qt(deckName(target.deck));
      }
    }
    G.turn++;
    myTurn(G, msg);
  }
  function end(G, gaveUp) {
    K.stopAll();
    const me = score(G, ME), bot = gaveUp ? Math.max(score(G, BOT), score(G, ME) + 1) : score(G, BOT);
    const win = !gaveUp && me > bot, draw = !gaveUp && me === bot;
    S().conqGames = (S().conqGames || 0) + 1;
    let extra = '';
    if (win) {
      S().conqWins = (S().conqWins || 0) + 1;
      if (G.ri === (S().conqRank || 0)) {
        S().conqRank = G.ri + 1;
        extra = S().conqRank >= I.RIVALS.length ? _t('Ты победил(а) всех соперников!') : _t('Следующий соперник открыт: ') + I.RIVALS[S().conqRank].e + ' ' + I.RIVALS[S().conqRank].name;
      }
    }
    I.save();
    const xp = win ? 40 + 10 * G.ri : draw ? 20 : 12;
    const scr = sky($('<div class="screen"><div class="result"><div class="title">' + (win ? '🏆 ' + esc(_t('Победа!')) : draw ? '🤝 ' + esc(_t('Ничья')) : esc(_t('Поражение'))) + '</div>' + scoreHtml(G) + boardHtml(G, null) +
      '<div class="card statrow"><div><b>' + count(G, ME) + '</b>' + esc(_t('островов')) + '</div><div><b>' + me + '</b>' + esc(_t('очков')) + '</div><div><b>+' + xp + '</b>' + esc(_t('опыта')) + '</div></div>' + (extra ? '<div class="sub">' + esc(extra) + '</div>' : '') +
      '<button class="btn c2">' + esc(_t('Реванш')) + '</button><button class="btn primary">' + esc(_t('Готово')) + '</button></div></div>'));
    const [a, b] = scr.querySelectorAll('.btn');
    a.onclick = () => I.maybeInterstitial(intro);
    b.onclick = () => I.maybeInterstitial(window.Compete.hub);
    show(scr);
    K.reward(xp);
  }

  // ---------- достижения ----------
  [
    { id: 'conq1', e: '🗺️', name: _t('Завоеватель'), d: _t('Выиграй «Захват архипелага»'), ok: () => (S().conqWins || 0) >= 1 },
    { id: 'conqAll', e: '👑', name: _t('Властелин архипелага'), d: _t('Победи всех 7 соперников в «Захвате архипелага»'), ok: () => (S().conqRank || 0) >= I.RIVALS.length },
  ].forEach((a) => { if (!I.ACH.some((x) => x.id === a.id)) I.ACH.push(a); });

  window.Conquest = { row, intro, _test: { newBoard, moves, cellLv } };
})();
