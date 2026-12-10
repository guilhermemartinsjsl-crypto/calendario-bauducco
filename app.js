import { firebaseConfig, ADMIN_EMAIL } from "./firebase-config.js";

// =====================================================
// CONFIGURAÇÕES DO CALENDÁRIO
// =====================================================

const MONTHS = [
  { year: 2026, month: 11, label: "Dezembro", yearLabel: "2026" },
  { year: 2027, month: 0, label: "Janeiro", yearLabel: "2027" }
];

const INITIAL_PLANNED_DATES = [
  "2026-12-23",
  "2026-12-28",
  "2026-12-29",
  "2026-12-30",
  "2027-01-04",
  "2027-01-05",
  "2027-01-06",
  "2027-01-07",
  "2027-01-08",
  "2027-01-11",
  "2027-01-12",
  "2027-01-13",
  "2027-01-14",
  "2027-01-15"
];

const WEEKDAYS = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb"
];

const isAdminRoute =
  new URLSearchParams(window.location.search).get("admin") === "1";

const hasFirebaseConfig =
  !Object.values(firebaseConfig).some(value =>
    String(value).includes("COLE_AQUI")
  );

const hasAdminEmail =
  Boolean(ADMIN_EMAIL) &&
  ADMIN_EMAIL !== "SEU_EMAIL_GMAIL";

// =====================================================
// ESTADO DO APLICATIVO
// =====================================================

const state = {
  days: buildInitialDays(),
  canEdit: false,
  selectedDate: null,
  db: null,
  auth: null,
  calendarRef: null,
  firebaseApi: null
};

// =====================================================
// ELEMENTOS DA INTERFACE
// =====================================================

const el = {
  adminBar: document.querySelector("#adminBar"),
  adminTitle: document.querySelector("#adminTitle"),
  adminMessage: document.querySelector("#adminMessage"),

  loginBtn: document.querySelector("#loginBtn"),
  logoutBtn: document.querySelector("#logoutBtn"),

  syncText: document.querySelector("#syncText"),

  calendarRoot: document.querySelector("#calendarRoot"),

  plannedCount: document.querySelector("#plannedCount"),
  confirmedCount: document.querySelector("#confirmedCount"),

  plannedValue: document.querySelector("#plannedValue"),
  confirmedValue: document.querySelector("#confirmedValue"),

  plannedSummaryCount:
    document.querySelector("#plannedSummaryCount"),

  confirmedSummaryCount:
    document.querySelector("#confirmedSummaryCount"),

  cancelledSummaryCount:
    document.querySelector("#cancelledSummaryCount"),

  plannedList: document.querySelector("#plannedList"),
  confirmedList: document.querySelector("#confirmedList"),
  cancelledList: document.querySelector("#cancelledList"),

  editDialog: document.querySelector("#editDialog"),
  editForm: document.querySelector("#editForm"),

  dialogDate: document.querySelector("#dialogDate"),
  tripFields: document.querySelector("#tripFields"),

  idaInput: document.querySelector("#idaInput"),
  voltaInput: document.querySelector("#voltaInput"),

  formError: document.querySelector("#formError"),

  closeDialogBtn: document.querySelector("#closeDialogBtn"),
  cancelDialogBtn: document.querySelector("#cancelDialogBtn")
};

// =====================================================
// DATAS INICIAIS
// =====================================================

function buildInitialDays() {
  const days = {};

  for (const key of INITIAL_PLANNED_DATES) {
    days[key] = {
      status: "previsto",
      ida: false,
      volta: false
    };
  }

  return days;
}

// =====================================================
// FUNÇÕES DE DATA
// =====================================================

function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseDate(key) {
  const [year, month, day] = key.split("-").map(Number);

  return new Date(year, month - 1, day, 12);
}

function formatFullDate(key) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(parseDate(key));
}

function formatShortDate(key) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit"
  }).format(parseDate(key)).replace(".", "");
}

// =====================================================
// VALORES FINANCEIROS
// =====================================================

function money(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0
  }).format(value);
}

function dayValue(day) {
  if (day?.status !== "confirmado") {
    return 0;
  }

  return (
    (day.ida ? 20 : 0) +
    (day.volta ? 20 : 0)
  );
}

// =====================================================
// STATUS DOS DIAS
// =====================================================

function statusText(day) {
  if (!day || day.status === "none") {
    return "";
  }

  if (day.status === "previsto") {
    return "Previsto";
  }

  if (day.status === "cancelado") {
    return "Cancelado";
  }

  if (day.status === "confirmado") {
    return "Confirmado";
  }

  return "";
}

function tripText(day) {
  if (day?.status === "previsto") {
    return "Ida e volta previstas";
  }

  if (day?.status !== "confirmado") {
    return "";
  }

  if (day.ida && day.volta) {
    return `Ida + volta • ${money(40)}`;
  }

  if (day.ida) {
    return `Somente ida • ${money(20)}`;
  }

  if (day.volta) {
    return `Somente volta • ${money(20)}`;
  }

  return "Trecho não informado";
}

// =====================================================
// ATUALIZAÇÃO DA INTERFACE
// =====================================================

function render() {
  renderCalendars();
  renderMetrics();
  renderSummary();
}

// =====================================================
// CALENDÁRIOS
// =====================================================

function renderCalendars() {
  el.calendarRoot.innerHTML = "";

  for (const monthInfo of MONTHS) {
    const card = document.createElement("article");
    card.className = "month-card";

    const header = document.createElement("div");
    header.className = "month-header";

    header.innerHTML = `
      <h2>
        ${monthInfo.label}
        <strong>${monthInfo.yearLabel}</strong>
      </h2>
      <span>
        ${
          state.canEdit
            ? "Toque em um dia para editar"
            : "Status atualizado automaticamente"
        }
      </span>
    `;

    card.appendChild(header);

    const weekdays = document.createElement("div");
    weekdays.className = "weekdays";

    WEEKDAYS.forEach(name => {
      const item = document.createElement("span");
      item.textContent = name;
      weekdays.appendChild(item);
    });

    card.appendChild(weekdays);

    const grid = document.createElement("div");
    grid.className = "month-grid";

    const firstWeekday = new Date(
      monthInfo.year,
      monthInfo.month,
      1,
      12
    ).getDay();

    const numberOfDays = new Date(
      monthInfo.year,
      monthInfo.month + 1,
      0,
      12
    ).getDate();

    for (let index = 0; index < firstWeekday; index++) {
      const spacer = document.createElement("div");
      spacer.className = "day-spacer";
      spacer.setAttribute("aria-hidden", "true");

      grid.appendChild(spacer);
    }

    for (
      let dayNumber = 1;
      dayNumber <= numberOfDays;
      dayNumber++
    ) {
      const key = dateKey(
        monthInfo.year,
        monthInfo.month,
        dayNumber
      );

      const weekday = new Date(
        monthInfo.year,
        monthInfo.month,
        dayNumber,
        12
      ).getDay();

      const isSaturday = weekday === 6;

      const data = state.days[key] || {
        status: "none",
        ida: false,
        volta: false
      };

      const editable =
        state.canEdit && !isSaturday;

      const day = document.createElement(
        editable ? "button" : "div"
      );

      day.className = `
        day
        ${
          data.status && data.status !== "none"
            ? `status-${data.status}`
            : ""
        }
        ${isSaturday ? "is-saturday" : ""}
        ${editable ? "editable" : ""}
      `.trim();

      if (editable) {
        day.type = "button";
      }

      day.dataset.date = key;

      day.setAttribute(
        "aria-label",
        `${formatFullDate(key)}${
          statusText(data)
            ? `, ${statusText(data)}`
            : ""
        }${
          isSaturday
            ? ", sábado sem edição"
            : ""
        }`
      );

      const number = document.createElement("span");
      number.className = "day-number";
      number.textContent = dayNumber;

      day.appendChild(number);

      if (statusText(data)) {
        const status = document.createElement("span");
        status.className = "day-status";
        status.textContent = statusText(data);

        day.appendChild(status);
      }

      const detailText = isSaturday
        ? "Sábado"
        : tripText(data);

      if (detailText) {
        const detail = document.createElement("span");
        detail.className = "day-detail";
        detail.textContent = detailText;

        day.appendChild(detail);
      }

      if (editable) {
        day.addEventListener("click", () => {
          openEditor(key);
        });
      }

      grid.appendChild(day);
    }

    card.appendChild(grid);
    el.calendarRoot.appendChild(card);
  }
}

// =====================================================
// INDICADORES FINANCEIROS
// =====================================================

function renderMetrics() {
  const values = Object.values(state.days);

  const planned = values.filter(
    day => day.status === "previsto"
  );

  const confirmed = values.filter(
    day => day.status === "confirmado"
  );

  const confirmedTotal = confirmed.reduce(
    (sum, day) => sum + dayValue(day),
    0
  );

  el.plannedCount.textContent =
    String(planned.length);

  el.confirmedCount.textContent =
    String(confirmed.length);

  el.plannedValue.textContent =
    money(planned.length * 40);

  el.confirmedValue.textContent =
    money(confirmedTotal);
}

// =====================================================
// RESUMO DOS DIAS
// =====================================================

function renderSummary() {
  const groups = {
    previsto: Object.entries(state.days).filter(
      ([, day]) => day.status === "previsto"
    ),

    confirmado: Object.entries(state.days).filter(
      ([, day]) => day.status === "confirmado"
    ),

    cancelado: Object.entries(state.days).filter(
      ([, day]) => day.status === "cancelado"
    )
  };

  el.plannedSummaryCount.textContent =
    String(groups.previsto.length);

  el.confirmedSummaryCount.textContent =
    String(groups.confirmado.length);

  el.cancelledSummaryCount.textContent =
    String(groups.cancelado.length);

  renderDateList(
    el.plannedList,
    groups.previsto,
    "previsto"
  );

  renderDateList(
    el.confirmedList,
    groups.confirmado,
    "confirmado"
  );

  renderDateList(
    el.cancelledList,
    groups.cancelado,
    "cancelado"
  );
}

function renderDateList(container, entries, status) {
  container.innerHTML = "";

  const sorted = [...entries].sort(
    ([a], [b]) => a.localeCompare(b)
  );

  if (!sorted.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Nenhum dia nesta situação.";

    container.appendChild(empty);
    return;
  }

  for (const [key, day] of sorted) {
    const chip = document.createElement("div");
    chip.className = "date-chip";

    const detail =
      status === "confirmado"
        ? tripText(day)
        : statusText(day);

    const strong = document.createElement("strong");
    strong.textContent = formatShortDate(key);

    const span = document.createElement("span");
    span.textContent = detail;

    chip.append(strong, span);
    container.appendChild(chip);
  }
}

// =====================================================
// EDIÇÃO DOS DIAS
// =====================================================

function openEditor(key) {
  if (!state.canEdit) {
    return;
  }

  const date = parseDate(key);

  if (date.getDay() === 6) {
    return;
  }

  state.selectedDate = key;

  const day = state.days[key] || {
    status: "none",
    ida: false,
    volta: false
  };

  el.dialogDate.textContent =
    formatFullDate(key);

  el.editForm.elements.status.value =
    day.status || "none";

  el.idaInput.checked =
    Boolean(day.ida);

  el.voltaInput.checked =
    Boolean(day.volta);

  el.formError.classList.add("hidden");

  updateTripVisibility();

  el.editDialog.showModal();
}

function closeEditor() {
  state.selectedDate = null;

  if (el.editDialog.open) {
    el.editDialog.close();
  }
}

function updateTripVisibility() {
  const status =
    el.editForm.elements.status.value;

  el.tripFields.classList.toggle(
    "hidden",
    status !== "confirmado"
  );
}

// =====================================================
// SALVAR ALTERAÇÕES NO FIRESTORE
// =====================================================

async function saveSelectedDay(event) {
  event.preventDefault();

  if (!state.canEdit || !state.selectedDate) {
    return;
  }

  const status =
    el.editForm.elements.status.value;

  const day = {
    status,
    ida:
      status === "confirmado"
        ? el.idaInput.checked
        : false,

    volta:
      status === "confirmado"
        ? el.voltaInput.checked
        : false
  };

  if (
    status === "confirmado" &&
    !day.ida &&
    !day.volta
  ) {
    el.formError.textContent =
      "Selecione pelo menos ida ou volta para confirmar o dia.";

    el.formError.classList.remove("hidden");
    return;
  }

  const key = state.selectedDate;

  if (
    !state.db ||
    !state.calendarRef ||
    !state.firebaseApi
  ) {
    el.syncText.textContent =
      "Firebase indisponível. Alteração não salva.";

    return;
  }

  try {
    const {
      updateDoc,
      serverTimestamp,
      FieldPath
    } = state.firebaseApi;

    // A atualização utiliza um campo específico,
    // preservando os demais dias do calendário.

    const fieldPath = new FieldPath("days", key);

    await updateDoc(
      state.calendarRef,
      fieldPath,
      day,
      "updatedAt",
      serverTimestamp()
    );

    state.days[key] = day;

    render();
    closeEditor();

    el.syncText.textContent =
      "Alteração salva ao vivo";

  } catch (error) {
    console.error(
      "Erro ao salvar calendário:",
      error
    );

    el.syncText.textContent =
      "Falha ao salvar — tente novamente";

    el.formError.textContent =
      "Não foi possível salvar. Verifique sua conexão e tente novamente.";

    el.formError.classList.remove("hidden");
  }
}

// =====================================================
// INTERFACE ADMINISTRATIVA
// =====================================================

function configureAdminBar() {
  if (!isAdminRoute) {
    return;
  }

  el.adminBar.classList.remove("hidden");

  if (!hasFirebaseConfig || !hasAdminEmail) {
    state.canEdit = false;

    el.adminTitle.textContent =
      "Configuração necessária";

    el.adminMessage.textContent =
      "Configure o Firebase para habilitar a edição.";

    el.loginBtn.classList.add("hidden");

    render();
  }
}

// =====================================================
// INICIALIZAÇÃO DO FIREBASE
// =====================================================

async function startFirebase() {
  if (!hasFirebaseConfig || !hasAdminEmail) {
    el.syncText.textContent =
      "Firebase ainda não configurado";

    return;
  }

  try {
    const [
      appModule,
      firestoreModule,
      authModule
    ] = await Promise.all([
      import(
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"
      ),

      import(
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"
      ),

      import(
        "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"
      )
    ]);

    const app =
      appModule.initializeApp(firebaseConfig);

    state.db =
      firestoreModule.getFirestore(app);

    state.auth =
      authModule.getAuth(app);

    state.calendarRef =
      firestoreModule.doc(
        state.db,
        "calendars",
        "public"
      );

    state.firebaseApi = {
      ...firestoreModule,
      ...authModule
    };

    // =================================================
    // SINCRONIZAÇÃO EM TEMPO REAL
    // =================================================

    firestoreModule.onSnapshot(
      state.calendarRef,

      snapshot => {
        if (
          snapshot.exists() &&
          snapshot.data().days
        ) {
          state.days = snapshot.data().days;

          render();

          el.syncText.textContent =
            "Atualizado em tempo real";

        } else {
          el.syncText.textContent =
            isAdminRoute
              ? "Entre para inicializar o calendário"
              : "Aguardando configuração inicial";
        }
      },

      error => {
        console.error(
          "Erro de sincronização:",
          error
        );

        el.syncText.textContent =
          "Não foi possível sincronizar";
      }
    );

    // =================================================
    // VERIFICAÇÃO DO ADMINISTRADOR
    // =================================================

    authModule.onAuthStateChanged(
      state.auth,

      async user => {
        const authorized = Boolean(
          user &&
          user.email &&
          user.email.toLowerCase() ===
            ADMIN_EMAIL.toLowerCase()
        );

        state.canEdit =
          authorized && isAdminRoute;

        if (isAdminRoute) {
          el.loginBtn.classList.toggle(
            "hidden",
            Boolean(user)
          );

          el.logoutBtn.classList.toggle(
            "hidden",
            !user
          );

          el.adminTitle.textContent =
            authorized
              ? "Modo administrador ativo"
              : "Modo administrador";

          el.adminMessage.textContent =
            authorized
              ? `Conectado como ${user.email}. Toque em qualquer dia, exceto sábado, para editar.`
              : user
                ? "Esta conta não tem autorização para editar."
                : "Entre com a conta autorizada para editar.";
        }

        if (user && !authorized) {
          await authModule.signOut(state.auth);

          if (isAdminRoute) {
            alert(
              "Esta conta não está autorizada a editar o calendário."
            );
          }

          return;
        }

        if (authorized) {
          try {
            const snapshot =
              await firestoreModule.getDoc(
                state.calendarRef
              );

            if (!snapshot.exists()) {
              await firestoreModule.setDoc(
                state.calendarRef,
                {
                  days: buildInitialDays(),
                  updatedAt:
                    firestoreModule.serverTimestamp()
                }
              );
            }

          } catch (error) {
            console.error(
              "Erro ao verificar calendário:",
              error
            );

            el.syncText.textContent =
              "Erro ao verificar os dados";
          }
        }

        render();
      }
    );

  } catch (error) {
    console.error(
      "Erro ao inicializar Firebase:",
      error
    );

    el.syncText.textContent =
      "Erro ao carregar sincronização";
  }
}

// =====================================================
// LOGIN GOOGLE
// FUNCIONA COM POPUP NO COMPUTADOR E CELULAR
// =====================================================

async function login() {
  if (!state.auth || !state.firebaseApi) {
    alert(
      "A autenticação ainda não está disponível."
    );

    return;
  }

  const provider =
    new state.firebaseApi.GoogleAuthProvider();

  try {
    await state.firebaseApi.signInWithPopup(
      state.auth,
      provider
    );

  } catch (error) {
    console.error(
      "Erro na autenticação:",
      error
    );

    if (
      error.code === "auth/popup-closed-by-user"
    ) {
      return;
    }

    if (
      error.code === "auth/popup-blocked"
    ) {
      alert(
        "O navegador bloqueou a janela de login. " +
        "Permita pop-ups para este site e tente novamente."
      );

      return;
    }

    if (
      error.code === "auth/unauthorized-domain"
    ) {
      alert(
        "O domínio do GitHub não está autorizado no Firebase."
      );

      return;
    }

    alert(
      "Não foi possível entrar como administrador. " +
      "Erro: " +
      (error.code || error.message)
    );
  }
}

// =====================================================
// SAIR DA CONTA
// =====================================================

async function logout() {
  if (
    state.auth &&
    state.firebaseApi
  ) {
    try {
      await state.firebaseApi.signOut(
        state.auth
      );

    } catch (error) {
      console.error(
        "Erro ao sair:",
        error
      );

      alert(
        "Não foi possível sair da conta."
      );
    }
  }
}

// =====================================================
// EVENTOS DO APLICATIVO
// =====================================================

el.editForm.addEventListener(
  "change",
  updateTripVisibility
);

el.editForm.addEventListener(
  "submit",
  saveSelectedDay
);

el.closeDialogBtn.addEventListener(
  "click",
  closeEditor
);

el.cancelDialogBtn.addEventListener(
  "click",
  closeEditor
);

el.loginBtn.addEventListener(
  "click",
  login
);

el.logoutBtn.addEventListener(
  "click",
  logout
);

el.editDialog.addEventListener(
  "click",
  event => {
    if (
      event.target === el.editDialog
    ) {
      closeEditor();
    }
  }
);

// =====================================================
// INICIAR APLICAÇÃO
// =====================================================

configureAdminBar();

render();

startFirebase();
