const app = {
    // --- State ---
    state: {
        currentTopic: null,
        currentMode: 'time-run',
        currentQuestion: null,
        sessionHistory: [], // Track all questions in session
        sessionCorrect: 0,
        totalAttempted: 0,
        timeLeft: 60,
        timerInterval: null,
        startTime: null,
        totalSolved: parseInt(localStorage.getItem('prime_total_solved')) || 0,
        questionsGoal: 20
    },

    // --- UI Elements ---
    els: {
        home: document.getElementById('prime-home'),
        arena: document.getElementById('prime-arena'),
        results: document.getElementById('prime-results'),
        title: document.getElementById('prime-title'),
        modeTag: document.getElementById('mode-display'),
        timerLabel: document.getElementById('timer-label'),
        timerVal: document.getElementById('timer-val'),
        solvedVal: document.getElementById('solved-val'),
        counter: document.getElementById('global-counter'),
        qText: document.getElementById('q-text'),
        input: document.getElementById('prime-input'),
        resCorrect: document.getElementById('res-correct'),
        resPerf: document.getElementById('res-perf')
    },

    // --- Initialization ---
    init() {
        this.els.counter.innerText = this.state.totalSolved;
    },

    // --- Navigation ---
    showView(id) {
        [this.els.home, this.els.arena, this.els.results].forEach(el => el.classList.add('hidden'));
        document.getElementById(`prime-${id}`).classList.remove('hidden');
    },

    home() {
        this.stopTimer();
        document.body.classList.remove('focus-mode');
        this.showView('home');
    },

    // --- Game Logic ---
    start(topic) {
        this.state.currentTopic = topic;
        this.state.sessionCorrect = 0;
        this.state.totalAttempted = 0;
        this.state.sessionHistory = []; // Reset history
        this.state.startTime = Date.now();
        
        this.els.title.innerText = topic.replace('-', ' ');
        this.els.solvedVal.innerText = '0';
        
        this.setupMode();
        this.showView('arena');
        this.nextQuestion();
        this.startTimer();
        
        document.body.classList.add('focus-mode');
        setTimeout(() => this.els.input.focus(), 100);
    },

    setMode(mode) {
        this.state.currentMode = mode;
        this.els.modeTag.innerText = mode.replace('-', ' ').toUpperCase();
        if(!this.els.arena.classList.contains('hidden')) {
            this.start(this.state.currentTopic); 
        }
    },

    setupMode() {
        if (this.state.currentMode === 'time-run') {
            this.state.timeLeft = 60;
            this.els.timerLabel.innerText = 'TIME';
            this.els.timerVal.innerText = '60s';
        } else if (this.state.currentMode === 'question-run') {
            this.state.timeLeft = 0; 
            this.els.timerLabel.innerText = 'GOAL';
            this.els.timerVal.innerText = `0/${this.state.questionsGoal}`;
        } else if (this.state.currentMode === 'fastest-finger') {
            this.state.timeLeft = 5;
            this.els.timerLabel.innerText = 'SPEED';
            this.els.timerVal.innerText = '5s';
        }
    },

    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            const mode = this.state.currentMode;
            if (mode === 'time-run') {
                this.state.timeLeft--;
                this.els.timerVal.innerText = `${this.state.timeLeft}s`;
                if (this.state.timeLeft <= 10) this.els.timerVal.classList.add('low-time');
                if (this.state.timeLeft <= 0) this.finish();
            } else if (mode === 'question-run') {
                this.state.timeLeft++;
            } else if (mode === 'fastest-finger') {
                this.state.timeLeft--;
                this.els.timerVal.innerText = `${this.state.timeLeft}s`;
                if (this.state.timeLeft <= 0) this.finish();
            }
        }, 1000);
    },

    stopTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
    },

    nextQuestion() {
        let diff = 'easy';
        const score = this.state.sessionCorrect;
        if (score > 5) diff = 'medium';
        if (score > 15) diff = 'hard';

        this.state.currentQuestion = this.generators[this.state.currentTopic](diff);
        
        this.els.qText.style.animation = 'none';
        this.els.qText.offsetHeight; 
        this.els.qText.style.animation = '';
        
        this.els.qText.innerHTML = this.state.currentQuestion.text;
        this.els.input.value = '';
        this.els.input.classList.remove('correct-anim', 'wrong-anim');
        
        if (this.state.currentMode === 'fastest-finger') {
            this.state.timeLeft = 5;
            this.els.timerVal.innerText = '5s';
        }

        this.els.input.focus();
    },

    onInput() {
        const val = parseFloat(this.els.input.value);
        if (isNaN(val)) return;
        const correct = parseFloat(this.state.currentQuestion.answer);
        if (Math.abs(val - correct) < 0.001) {
            this.verify();
        }
    },

    verify() {
        const val = parseFloat(this.els.input.value);
        const correct = parseFloat(this.state.currentQuestion.answer);
        this.state.totalAttempted++;
        
        const qData = {
            id: this.state.sessionHistory.length + 1,
            text: this.state.currentQuestion.text,
            correctAnswer: correct,
            userAnswer: val,
            isCorrect: Math.abs(val - correct) < 0.01,
            solution: this.state.currentQuestion.solution
        };

        this.state.sessionHistory.push(qData);

        if (qData.isCorrect) {
            this.handleCorrect();
        } else {
            this.handleWrong();
        }
    },

    handleCorrect() {
        this.state.sessionCorrect++;
        this.state.totalSolved++;
        localStorage.setItem('prime_total_solved', this.state.totalSolved);
        this.els.counter.innerText = this.state.totalSolved;
        this.els.solvedVal.innerText = this.state.sessionCorrect;
        
        this.els.input.classList.add('correct-anim');

        if (this.state.currentMode === 'question-run') {
            this.els.timerVal.innerText = `${this.state.sessionCorrect}/${this.state.questionsGoal}`;
            if (this.state.sessionCorrect >= this.state.questionsGoal) {
                setTimeout(() => this.finish(), 300);
                return;
            }
        }

        setTimeout(() => this.nextQuestion(), 200);
    },

    handleWrong() {
        this.els.input.classList.add('wrong-anim');
        setTimeout(() => {
            this.els.input.classList.remove('wrong-anim');
            this.els.input.value = '';
        }, 400);
    },

    finish() {
        this.stopTimer();
        this.els.resCorrect.innerText = this.state.sessionCorrect;
        const elapsed = (Date.now() - this.state.startTime) / 1000;
        this.els.resPerf.innerText = (elapsed / (this.state.sessionCorrect || 1)).toFixed(2) + 's/q';
        
        this.renderHistory();
        this.showView('results');
        this.fireConfetti();
    },

    renderHistory() {
        const container = document.getElementById('history-analysis');
        if(!container) return;

        let html = '<div class="history-grid-prime">';
        this.state.sessionHistory.reverse().forEach(q => {
            html += `
                <div class="history-item-prime ${q.isCorrect ? 'h-correct' : 'h-wrong'}">
                    <div class="h-meta">
                        <span class="h-id">#${q.id}</span>
                        <span class="h-check">${q.isCorrect ? 'CORRECT' : 'ERROR'}</span>
                    </div>
                    <div class="h-question">${q.text}</div>
                    <div class="h-details">
                        <div class="h-row"><span>Your Answer:</span> <strong>${q.userAnswer}</strong></div>
                        <div class="h-row"><span>Correct:</span> <strong>${q.correctAnswer}</strong></div>
                        <div class="h-solution"><em>Analysis:</em> ${q.solution}</div>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
        this.state.sessionHistory.reverse(); // put it back
    },

    fireConfetti() {
        const container = document.getElementById('prime-app');
        for (let i = 0; i < 40; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 60%)`;
            confetti.style.animationDelay = (Math.random() * 1.5) + 's';
            container.appendChild(confetti);
            setTimeout(() => confetti.remove(), 3000);
        }
    },

    // --- Math Engine ---
    generators: {
        square(diff) {
            let max = diff === 'easy' ? 20 : (diff === 'medium' ? 50 : 100);
            let n = Math.floor(Math.random() * max) + 1;
            return { 
                text: `${n}<sup>2</sup>`, 
                answer: n * n,
                solution: `${n} &times; ${n} = ${n*n}. Use (a+b)² if needed.`
            };
        },
        cube(diff) {
            let max = diff === 'easy' ? 10 : (diff === 'medium' ? 20 : 30);
            let n = Math.floor(Math.random() * max) + 1;
            return { 
                text: `${n}<sup>3</sup>`, 
                answer: n * n * n,
                solution: `${n} &times; ${n} &times; ${n} = ${n*n*n}.`
            };
        },
        'square-root'(diff) {
            let max = diff === 'easy' ? 20 : (diff === 'medium' ? 50 : 80);
            let n = Math.floor(Math.random() * max) + 1;
            return { 
                text: `&radic;${n * n}`, 
                answer: n,
                solution: `Check end digits. Only ${n} squared ends in ${ (n*n).toString().slice(-1) }.`
            };
        },
        'cube-root'(diff) {
            let max = diff === 'easy' ? 10 : (diff === 'medium' ? 20 : 30);
            let n = Math.floor(Math.random() * max) + 1;
            return { 
                text: `<sup>3</sup>&radic;${n * n * n}`, 
                answer: n,
                solution: `Cubes usually end in unique digits. ${n}³ = ${n*n*n}.`
            };
        },
        table(diff) {
            let maxA = diff === 'easy' ? 12 : (diff === 'medium' ? 25 : 50);
            let a = Math.floor(Math.random() * maxA) + 1;
            let b = Math.floor(Math.random() * 12) + 1;
            return { 
                text: `${a} &times; ${b}`, 
                answer: a * b,
                solution: `Standard multiplication logic: ${a} times ${b}.`
            };
        },
        percentage(diff) {
            let p = diff === 'easy' ? (Math.floor(Math.random() * 10) + 1) * 10 : Math.floor(Math.random() * 99) + 1;
            let n = diff === 'easy' ? (Math.floor(Math.random() * 20) + 1) * 10 : Math.floor(Math.random() * 999) + 100;
            return { 
                text: `${p}% of ${n}`, 
                answer: (p * n) / 100,
                solution: `(${p}/100) &times; ${n} = ${(p*n)/100}. Tip: Find 10% first.`
            };
        },
        fraction(diff) {
            let d = Math.floor(Math.random() * 8) + 2;
            let n1 = Math.floor(Math.random() * 10) + 1;
            let n2 = Math.floor(Math.random() * 10) + 1;
            return { 
                text: `${n1}/${d} + ${n2}/${d}`, 
                answer: (n1 + n2) / d,
                solution: `Since denominators are same, add numerators: (${n1}+${n2})/${d}.`
            };
        },
        'data-interpretation'() {
            const items = ['Stock', 'Bonds', 'Cash'];
            const data = items.map(item => [item, Math.floor(Math.random() * 200) + 50, Math.floor(Math.random() * 200) + 50]);
            const r = Math.floor(Math.random() * 3);
            const isSum = Math.random() > 0.5;
            const val = isSum ? data[r][1] + data[r][2] : Math.abs(data[r][1] - data[r][2]);
            return { 
                text: `${isSum ? 'Total' : 'Diff'} for ${data[r][0]}?`, 
                answer: val,
                solution: isSum ? `${data[r][1]} + ${data[r][2]}` : `|${data[r][1]} - ${data[r][2]}|`
            };
        },
        simplification(diff) {
            let a = Math.floor(Math.random() * 20) + 10, b = Math.floor(Math.random() * 10) + 5, c = Math.floor(Math.random() * 5) + 2;
            return { 
                text: `(${a} + ${b}) &times; ${c}`, 
                answer: (a + b) * c,
                solution: `BODMAS: First brackets (${a}+${b}=${a+b}), then multiply by ${c}.`
            };
        },
        addition(diff) {
            let r = diff === 'easy' ? 100 : 1000;
            let a = Math.floor(Math.random() * r), b = Math.floor(Math.random() * r);
            return { text: `${a} + ${b}`, answer: a + b, solution: `Standard vertical addition.` };
        },
        subtraction(diff) {
            let r = diff === 'easy' ? 100 : 1000;
            let a = Math.floor(Math.random() * r), b = Math.floor(Math.random() * Math.min(a, r));
            return { text: `${a} - ${b}`, answer: a - b, solution: `Subtraction with borrowing logic.` };
        },
        multiply(diff) {
            let rA = diff === 'easy' ? 12 : 50, rB = diff === 'easy' ? 12 : 20;
            let a = Math.floor(Math.random() * rA) + 1, b = Math.floor(Math.random() * rB) + 1;
            return { text: `${a} &times; ${b}`, answer: a * b, solution: `Break numbers (eg: ${a} &times; 10 + ${a} &times; remaining).` };
        },
        divide(diff) {
            let b = Math.floor(Math.random() * (diff === 'easy' ? 10 : 20)) + 2;
            let a = b * (Math.floor(Math.random() * 20) + 1);
            return { text: `${a} &divide; ${b}`, answer: a / b, solution: `Find quotient: ${a}/${b} = ${a/b}.` };
        }
    }
};


app.init();
