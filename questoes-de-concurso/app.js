const DATA_URL = "/data/banco-questoes-completo.json";
const STORAGE_KEY = "prazos-aprovacao-progresso-questoes-v1";

const $ = (selector) => document.querySelector(selector);
const elements = {
  catalog: $("#catalog-view"),
  quiz: $("#quiz-view"),
  grid: $("#subject-grid"),
  loading: $("#loading-state"),
  empty: $("#empty-state"),
  search: $("#subject-search"),
  level: $("#level-filter"),
  size: $("#session-size"),
  unseen: $("#unseen-only"),
  dialog: $("#finish-dialog"),
};

const state = {
  bank: [],
  subjects: [],
  progress: loadProgress(),
  session: null,
  lastSubject: null,
};

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      seen: new Set(Array.isArray(saved?.seen) ? saved.seen : []),
      correct: new Set(Array.isArray(saved?.correct) ? saved.correct : []),
    };
  } catch {
    return { seen: new Set(), correct: new Set() };
  }
}

function saveProgress() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ seen: [...state.progress.seen], correct: [...state.progress.correct] }),
  );
}

function number(value) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function escapeForSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

function levelLabel(level) {
  return { 1: "Básico", 2: "Intermediário", 3: "Avançado" }[Number(level)] ?? "Intermediário";
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function updateSummary() {
  const validSeen = state.bank.filter((question) => state.progress.seen.has(question.id)).length;
  const validCorrect = state.bank.filter((question) => state.progress.correct.has(question.id)).length;
  $("#total-questions").textContent = number(state.bank.length || 2000);
  $("#total-subjects").textContent = number(state.subjects.length || 20);
  $("#seen-total").textContent = number(validSeen);
  $("#accuracy-total").textContent = validSeen ? `${Math.round((validCorrect / validSeen) * 100)}%` : "—";
}

function buildSubjectCard(subject) {
  const card = document.createElement("button");
  const seen = subject.questions.filter((question) => state.progress.seen.has(question.id)).length;
  const progress = subject.questions.length ? Math.round((seen / subject.questions.length) * 100) : 0;
  card.type = "button";
  card.className = "subject-card";
  card.dataset.subject = subject.name;
  card.setAttribute("aria-label", `${subject.name}: ${subject.questions.length} questões, ${progress}% concluído`);

  const top = document.createElement("div");
  top.className = "card-top";
  const index = document.createElement("span");
  index.textContent = String(subject.index).padStart(2, "0");
  const count = document.createElement("span");
  count.textContent = `${number(subject.questions.length)} questões`;
  top.append(index, count);

  const title = document.createElement("h3");
  title.textContent = subject.name;

  const footer = document.createElement("div");
  footer.className = "card-progress";
  const status = document.createElement("span");
  status.textContent = `${number(seen)} vistas`;
  const percentage = document.createElement("strong");
  percentage.textContent = `${progress}%`;
  const track = document.createElement("div");
  track.className = "mini-track";
  const fill = document.createElement("span");
  fill.style.width = `${progress}%`;
  track.append(fill);
  footer.append(status, percentage, track);

  card.append(top, title, footer);
  card.addEventListener("click", () => startSession(subject.name));
  return card;
}

function renderSubjects() {
  const query = escapeForSearch(elements.search.value);
  const visible = state.subjects.filter((subject) => escapeForSearch(subject.name).includes(query));
  elements.grid.replaceChildren(...visible.map(buildSubjectCard));
  elements.empty.hidden = visible.length > 0;
}

function getCandidates(subjectName) {
  const selectedLevel = elements.level.value;
  return state.bank.filter(
    (question) =>
      (!subjectName || question.materia === subjectName) &&
      (selectedLevel === "all" || Number(question.nivel) === Number(selectedLevel)),
  );
}

function chooseQuestions(candidates) {
  const requested = elements.size.value === "all" ? candidates.length : Number(elements.size.value);
  const target = Math.min(requested, candidates.length);
  if (!elements.unseen.checked) return shuffle(candidates).slice(0, target);

  const unseen = shuffle(candidates.filter((question) => !state.progress.seen.has(question.id)));
  const seen = shuffle(candidates.filter((question) => state.progress.seen.has(question.id)));
  return [...unseen, ...seen].slice(0, target);
}

function startSession(subjectName = null) {
  const candidates = getCandidates(subjectName);
  if (!candidates.length) {
    window.alert("Não há questões com essa combinação de matéria e nível. Escolha outro filtro.");
    return;
  }

  const questions = chooseQuestions(candidates);
  state.lastSubject = subjectName;
  state.session = { questions, index: 0, score: 0, answered: false, selected: null };
  elements.catalog.hidden = true;
  elements.quiz.hidden = false;
  elements.dialog.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderQuestion();
}

function currentQuestion() {
  return state.session.questions[state.session.index];
}

function getQuestionAlternatives(question) {
  const alternatives = question.alternativas ?? { C: "Certo", E: "Errado" };
  return Object.entries(alternatives).sort(([first], [second]) => first.localeCompare(second));
}

function renderQuestion() {
  const question = currentQuestion();
  const { index, questions, score } = state.session;
  state.session.answered = false;
  state.session.selected = null;

  $("#quiz-position").textContent = `Questão ${index + 1} de ${questions.length}`;
  $("#quiz-score").textContent = `${score} ${score === 1 ? "acerto" : "acertos"}`;
  $("#quiz-progress-bar").style.width = `${(index / questions.length) * 100}%`;
  $("#question-subject").textContent = question.materia;
  $("#question-level").textContent = levelLabel(question.nivel);
  $("#question-format").textContent = question.formato === "multipla_escolha" ? "Múltipla escolha" : "Certo ou errado";
  $("#question-id").textContent = question.id;
  $("#question-topic").textContent = question.tema || question.assunto || "Conteúdo programático";
  $("#question-statement").textContent = question.enunciado;
  $("#feedback").hidden = true;
  $("#answer-form").hidden = false;
  $("#answer-form").querySelector(".quiz-actions").hidden = false;
  $("#check-answer").disabled = true;

  const answerContainer = $("#answers");
  answerContainer.replaceChildren();
  for (const [key, copy] of getQuestionAlternatives(question)) {
    const label = document.createElement("label");
    label.className = "answer-option";
    label.dataset.answer = key;
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = key;
    const letter = document.createElement("span");
    letter.className = "answer-letter";
    letter.textContent = key;
    const text = document.createElement("span");
    text.className = "answer-copy";
    text.textContent = copy;
    label.append(input, letter, text);
    input.addEventListener("change", () => {
      state.session.selected = key;
      answerContainer.querySelectorAll(".answer-option").forEach((option) => option.classList.remove("selected"));
      label.classList.add("selected");
      $("#check-answer").disabled = false;
    });
    answerContainer.append(label);
  }
}

function answerQuestion(event) {
  event.preventDefault();
  if (!state.session?.selected || state.session.answered) return;

  const question = currentQuestion();
  const isCorrect = state.session.selected === question.gabarito;
  state.session.answered = true;
  state.progress.seen.add(question.id);
  if (isCorrect) {
    state.session.score += 1;
    state.progress.correct.add(question.id);
  } else {
    state.progress.correct.delete(question.id);
  }
  saveProgress();

  document.querySelectorAll(".answer-option").forEach((option) => {
    option.classList.add("locked");
    option.querySelector("input").disabled = true;
    if (option.dataset.answer === question.gabarito) option.classList.add("correct");
    if (option.dataset.answer === state.session.selected && !isCorrect) option.classList.add("incorrect");
  });

  $("#answer-form").querySelector(".quiz-actions").hidden = true;
  showFeedback(question, isCorrect);
}

function showFeedback(question, isCorrect) {
  const feedback = $("#feedback");
  const title = feedback.querySelector(".feedback-title");
  title.classList.toggle("is-wrong", !isCorrect);
  $("#feedback-icon").textContent = isCorrect ? "✓" : "×";
  $("#feedback-heading").textContent = isCorrect ? "Resposta correta" : `Resposta incorreta — gabarito ${question.gabarito}`;
  $("#feedback-copy").textContent = question.justificativa || question.comentario || "Consulte o material da matéria para revisar este tópico.";

  const legacySources = Array.isArray(question.historico_legado)
    ? question.historico_legado.map((item) => item.fonte).filter(Boolean)
    : [];
  const legalCopy = question.base_legal || question.fonte || legacySources.join("; ");
  const legal = $("#legal-source");
  legal.hidden = !legalCopy;
  legal.textContent = legalCopy ? `Referência: ${legalCopy}` : "";

  const glossary = $("#glossary-links");
  glossary.replaceChildren();
  for (const slug of question.verbetes ?? []) {
    const link = document.createElement("a");
    link.href = `/glossario/#${encodeURIComponent(slug)}`;
    link.textContent = slug.replaceAll("-", " ");
    glossary.append(link);
  }

  feedback.hidden = false;
  $("#answer-form").hidden = true;
  feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function advance() {
  if (state.session.index >= state.session.questions.length - 1) {
    finishSession();
    return;
  }
  state.session.index += 1;
  renderQuestion();
  $(".question-card").scrollIntoView({ behavior: "smooth", block: "start" });
}

function finishSession() {
  const { score, questions } = state.session;
  const percentage = Math.round((score / questions.length) * 100);
  $("#finish-score").textContent = `${score}/${questions.length}`;
  $("#finish-copy").textContent = `${percentage}% de aproveitamento nesta sessão. Seu progresso por matéria já foi atualizado.`;
  $("#quiz-progress-bar").style.width = "100%";
  elements.dialog.hidden = false;
}

function returnToCatalog() {
  elements.dialog.hidden = true;
  elements.quiz.hidden = true;
  elements.catalog.hidden = false;
  state.session = null;
  updateSummary();
  renderSubjects();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function initialize() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Falha ${response.status}`);
    state.bank = await response.json();

    const bySubject = new Map();
    for (const question of state.bank) {
      const name = question.materia || "Outros conteúdos";
      bySubject.set(name, [...(bySubject.get(name) ?? []), question]);
    }
    state.subjects = [...bySubject.entries()]
      .sort(([first], [second]) => first.localeCompare(second, "pt-BR"))
      .map(([name, questions], index) => ({ name, questions, index: index + 1 }));

    elements.loading.hidden = true;
    updateSummary();
    renderSubjects();
  } catch (error) {
    console.error(error);
    elements.loading.textContent = "Não foi possível carregar o banco agora. Atualize a página para tentar novamente.";
  }
}

elements.search.addEventListener("input", renderSubjects);
$("#random-session").addEventListener("click", () => startSession(null));
$("#answer-form").addEventListener("submit", answerQuestion);
$("#skip-question").addEventListener("click", advance);
$("#next-question").addEventListener("click", advance);
$("#quiz-back").addEventListener("click", returnToCatalog);
$("#finish-catalog").addEventListener("click", returnToCatalog);
$("#repeat-session").addEventListener("click", () => startSession(state.lastSubject));
$("#reset-progress").addEventListener("click", () => {
  if (!window.confirm("Deseja apagar todo o progresso salvo neste aparelho?")) return;
  state.progress.seen.clear();
  state.progress.correct.clear();
  saveProgress();
  updateSummary();
  renderSubjects();
});

document.addEventListener("keydown", (event) => {
  if (elements.quiz.hidden || !state.session) return;
  if (/^[a-e]$/i.test(event.key) && !state.session.answered) {
    const input = document.querySelector(`.answer-option[data-answer="${event.key.toUpperCase()}"] input`);
    input?.click();
  }
  if (event.key === "Enter" && state.session.answered) advance();
});

initialize();
