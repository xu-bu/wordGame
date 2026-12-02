(() => {
  const words = Array.isArray(window.WORDS) ? window.WORDS : [];
  const roundDuration = 20;
  const elements = {
    answer: document.querySelector('#answer'),
    answerArea: document.querySelector('#answer-area'),
    answerNote: document.querySelector('#answer-note'),
    best: document.querySelector('#best'),
    clueLength: document.querySelector('#clue-length'),
    clueLabel: document.querySelector('#clue-label'),
    feedback: document.querySelector('#feedback'),
    fragment: document.querySelector('#fragment'),
    guess: document.querySelector('#guess'),
    nextRound: document.querySelector('#next-round'),
    revealAnswer: document.querySelector('#reveal-answer'),
    roundLabel: document.querySelector('#round-label'),
    score: document.querySelector('#score'),
    soundToggle: document.querySelector('#sound-toggle'),
    streak: document.querySelector('#streak'),
    submitGuess: document.querySelector('#submit-guess'),
    timer: document.querySelector('#timer'),
    timerBar: document.querySelector('#timer-bar'),
    wordCount: document.querySelector('#word-count')
  };

  const state = {
    answer: '',
    best: Number(localStorage.getItem('wordplay-best') || 0),
    fragment: '',
    pattern: '',
    clueMode: 'contiguous',
    cluePositions: [],
    round: 0,
    score: 0,
    soundOn: true,
    startedAt: 0,
    streak: 0,
    timerId: null,
    revealed: false
  };

  function chooseRound() {
    if (!words.length) return;
    const available = words.filter((word) => word.length >= 5 && /[a-z]/i.test(word));
    state.answer = available[Math.floor(Math.random() * available.length)].toLowerCase();
    const canUseSpacedClue = state.answer.length >= 7;
    state.clueMode = canUseSpacedClue && Math.random() < 0.45 ? 'spaced' : 'contiguous';
    if (state.clueMode === 'spaced') {
      // Leave at least one hidden letter on each side so the clue always
      // renders a leading and trailing blank.
      const maximum = Math.min(5, Math.floor((state.answer.length - 1) / 2));
      const fragmentLength = Math.floor(Math.random() * (maximum - 3 + 1)) + 3;
      const start = Math.floor(Math.random() * (state.answer.length - fragmentLength * 2)) + 1;
      state.cluePositions = Array.from({ length: fragmentLength }, (_, index) => start + index * 2);
      state.fragment = state.cluePositions.map((position) => state.answer[position]).join('');
      state.pattern = Array.from({ length: state.answer.length }, (_, index) =>
        state.cluePositions.includes(index) ? state.answer[index] : '_'
      ).join('');
    } else {
      const maximum = Math.min(5, state.answer.length - 2);
      const fragmentLength = Math.floor(Math.random() * (maximum - 3 + 1)) + 3;
      const start = Math.floor(Math.random() * (state.answer.length - fragmentLength - 1)) + 1;
      state.cluePositions = Array.from({ length: fragmentLength }, (_, index) => start + index);
      state.fragment = state.answer.slice(start, start + fragmentLength);
      state.pattern = '';
    }
    state.round += 1;
    state.revealed = false;
    state.startedAt = Date.now();
    clearInterval(state.timerId);
    updateRoundView();
    state.timerId = setInterval(updateTimer, 1000);
    elements.guess.focus({ preventScroll: true });
  }

  function updateRoundView() {
    elements.fragment.textContent = state.clueMode === 'spaced'
      ? state.pattern.split('').join(' ')
      : state.fragment;
    elements.fragment.classList.toggle('pattern', state.clueMode === 'spaced');
    elements.clueLabel.textContent = state.clueMode === 'spaced' ? 'A word matches this pattern' : 'A word contains';
    elements.clueLength.textContent = state.clueMode === 'spaced'
      ? `${state.fragment.length} letters shown · ${state.pattern.length - state.fragment.length} blanks`
      : `${state.fragment.length} letters`;
    elements.roundLabel.textContent = `ROUND ${String(state.round).padStart(2, '0')}`;
    elements.score.textContent = state.score;
    elements.streak.textContent = state.streak;
    elements.best.textContent = state.best;
    elements.guess.value = '';
    elements.guess.disabled = false;
    elements.submitGuess.disabled = false;
    elements.answerArea.hidden = true;
    elements.nextRound.hidden = true;
    elements.revealAnswer.hidden = false;
    setFeedback(state.clueMode === 'spaced'
      ? 'Each underscore stands for exactly one letter.'
      : 'The fragment can appear anywhere in your answer.');
    updateTimer();
  }

  function updateTimer() {
    if (state.revealed) return;
    const elapsed = (Date.now() - state.startedAt) / 1000;
    const remaining = Math.max(0, roundDuration - elapsed);
    const seconds = Math.ceil(remaining);
    elements.timer.textContent = seconds;
    elements.timerBar.style.transform = `scaleX(${remaining / roundDuration})`;
    elements.timer.classList.toggle('warning', remaining <= 5);
    elements.timerBar.classList.toggle('warning', remaining <= 5);
    if (remaining <= 0) revealAnswer('Time is up. Here is the word:');
  }

  function setFeedback(message, tone = '') {
    elements.feedback.textContent = message;
    elements.feedback.className = `feedback ${tone}`.trim();
  }

  function highlightFragment(word) {
    let output = '';
    let lastPosition = 0;
    state.cluePositions.forEach((position) => {
      output += escapeHtml(word.slice(lastPosition, position));
      output += `<mark>${escapeHtml(word[position])}</mark>`;
      lastPosition = position + 1;
    });
    return output + escapeHtml(word.slice(lastPosition));
  }

  function escapeHtml(value) {
    return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
  }

  function submitGuess() {
    if (state.revealed) return;
    const guess = elements.guess.value.trim().toLowerCase();
    if (!guess) {
      setFeedback('Type a word first, then send it in.', 'error');
      elements.guess.focus();
      return;
    }
    const matchesClue = state.clueMode === 'spaced'
      ? new RegExp(`^${state.pattern.split('').map((character) => character === '_' ? '[a-z]' : escapeRegExp(character)).join('')}$`).test(guess)
      : guess.includes(state.fragment);
    if (!matchesClue) {
      state.streak = 0;
      elements.streak.textContent = state.streak;
      setFeedback(state.clueMode === 'spaced'
        ? `Not quite. Your word doesn't match “${state.pattern.split('').join(' ')}”.`
        : `Not quite. “${state.fragment}” is not in that word.`, 'error');
      elements.guess.select();
      return;
    }
    const remaining = Math.max(0, roundDuration - (Date.now() - state.startedAt) / 1000);
    const points = Math.max(10, 100 + Math.round(remaining * 5) + state.streak * 10);
    state.score += points;
    state.streak += 1;
    state.best = Math.max(state.best, state.streak);
    localStorage.setItem('wordplay-best', String(state.best));
    elements.score.textContent = state.score;
    elements.streak.textContent = state.streak;
    elements.best.textContent = state.best;
    setFeedback(`Nice. +${points} points. Your word matches the clue.`, 'success');
    revealAnswer(`The deck word was ${state.answer}.`);
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function revealAnswer(message = `The deck word was ${state.answer}.`) {
    if (state.revealed) return;
    state.revealed = true;
    clearInterval(state.timerId);
    elements.answer.innerHTML = highlightFragment(state.answer);
    elements.answerArea.hidden = false;
    elements.answerNote.textContent = message;
    elements.guess.disabled = true;
    elements.submitGuess.disabled = true;
    elements.revealAnswer.hidden = true;
    elements.nextRound.hidden = false;
    elements.timer.textContent = '—';
    elements.timerBar.style.transform = 'scaleX(0)';
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    elements.soundToggle.setAttribute('aria-pressed', String(state.soundOn));
    elements.soundToggle.setAttribute('aria-label', state.soundOn ? 'Turn sound off' : 'Turn sound on');
    elements.soundToggle.title = state.soundOn ? 'Sound on' : 'Sound off';
    elements.soundToggle.firstElementChild.textContent = state.soundOn ? '◖' : '○';
  }

  elements.submitGuess.addEventListener('click', submitGuess);
  elements.revealAnswer.addEventListener('click', () => revealAnswer('Here is the answer. Ready for another?'));
  elements.nextRound.addEventListener('click', chooseRound);
  elements.soundToggle.addEventListener('click', toggleSound);
  elements.guess.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') submitGuess();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'r' && document.activeElement !== elements.guess) chooseRound();
  });

  elements.best.textContent = state.best;
  elements.wordCount.textContent = `${words.length.toLocaleString()} words in the deck`;
  chooseRound();
})();
