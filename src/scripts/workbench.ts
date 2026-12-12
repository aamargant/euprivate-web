import { workbenchScenarios, type WorkbenchScenario } from "../data/site.ts";

function renderHighlightedNodes(container: HTMLElement, text: string): void {
  container.replaceChildren();
  const tokenPattern = /\[[A-Z_]+_\d+\]/g;
  let lastIndex = 0;

  for (const match of text.matchAll(tokenPattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      container.append(document.createTextNode(text.slice(lastIndex, start)));
    }
    const mark = document.createElement("mark");
    mark.className = "pii-token";
    mark.textContent = match[0];
    container.append(mark);
    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    container.append(document.createTextNode(text.slice(lastIndex)));
  }
}

function setTableHeaders(row: HTMLElement | null, labels: readonly [string, string, string]): void {
  if (!row) return;
  row.replaceChildren();
  for (const label of labels) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    row.append(th);
  }
}

export function initWorkbench(root: HTMLElement): void {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-wb-tab]"));
  const modeToggle = root.querySelector<HTMLInputElement>("[data-wb-mode]");
  const leftTitleEl = root.querySelector<HTMLElement>("[data-wb-left-title]");
  const tableHeadRow = root.querySelector<HTMLElement>("[data-wb-table-head]");
  const notebookEl = root.querySelector<HTMLElement>("[data-wb-notebook]");
  const mappingsBody = root.querySelector<HTMLTableSectionElement>("[data-wb-mappings]");
  const footnoteEl = root.querySelector<HTMLElement>("[data-wb-footnote]");
  const questionRoleEl = root.querySelector<HTMLElement>("[data-wb-q-role]");
  const questionEl = root.querySelector<HTMLElement>("[data-wb-question]");
  const answerEl = root.querySelector<HTMLElement>("[data-wb-answer]");
  const citationsEl = root.querySelector<HTMLUListElement>("[data-wb-citations]");
  const panel = root.querySelector<HTMLElement>("[data-wb-panel]");

  if (tabs.length === 0) return;

  let currentScenario: WorkbenchScenario = workbenchScenarios[0]!;
  let showPseudonymization = modeToggle ? modeToggle.checked : false;

  const render = (): void => {
    for (const tab of tabs) {
      const selected = tab.dataset["wbTab"] === currentScenario.id;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
      if (selected && panel) panel.setAttribute("aria-labelledby", tab.id);
    }

    if (notebookEl) {
      notebookEl.textContent = currentScenario.notebook;
    }

    if (leftTitleEl) {
      leftTitleEl.textContent = showPseudonymization
        ? "Módulo opcional: seudonimización previa"
        : "Cuaderno privado en tu servidor";
    }

    if (footnoteEl) {
      footnoteEl.textContent = showPseudonymization
        ? "Módulo adicional opcional ejecutado dentro de tu perímetro antes de la inferencia. Datos ficticios."
        : "On-premise o nodo dedicado UE · Modelo open source en local · Datos ficticios de demostración.";
    }

    if (questionRoleEl) {
      questionRoleEl.textContent = showPseudonymization
        ? "Entrada seudonimizada recibida por el modelo local"
        : "Consulta procesada por tu modelo local";
    }

    if (questionEl) {
      renderHighlightedNodes(
        questionEl,
        showPseudonymization ? currentScenario.questionModel : currentScenario.questionTeam,
      );
    }

    if (answerEl) {
      renderHighlightedNodes(
        answerEl,
        showPseudonymization ? currentScenario.answerModel : currentScenario.answerTeam,
      );
    }

    if (mappingsBody) {
      mappingsBody.replaceChildren();
      if (showPseudonymization) {
        setTableHeaders(tableHeadRow, ["Dato detectado", "Etiqueta enviada al modelo", "Categoría"]);
        for (const item of currentScenario.mappings) {
          const row = document.createElement("tr");

          const tdOrig = document.createElement("td");
          tdOrig.className = "wb-original";
          tdOrig.textContent = item.original;

          const arrow = document.createElement("span");
          arrow.className = "wb-arrow";
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "→";

          const tdToken = document.createElement("td");
          const mark = document.createElement("mark");
          mark.className = "pii-token";
          mark.textContent = item.token;
          tdToken.append(arrow, mark);

          const tdCat = document.createElement("td");
          tdCat.className = "wb-cat";
          tdCat.textContent = item.category;

          row.append(tdOrig, tdToken, tdCat);
          mappingsBody.append(row);
        }
      } else {
        setTableHeaders(tableHeadRow, ["Documento indexado", "Extensión", "Permisos"]);
        for (const doc of currentScenario.documents) {
          const row = document.createElement("tr");

          const tdName = document.createElement("td");
          tdName.className = "wb-doc-name";
          tdName.textContent = doc.name;

          const tdPages = document.createElement("td");
          tdPages.className = "wb-doc-pages";
          tdPages.textContent = doc.pages;

          const tdAccess = document.createElement("td");
          const accessChip = document.createElement("span");
          accessChip.className = "wb-doc-access";
          accessChip.textContent = doc.access;
          tdAccess.append(accessChip);

          row.append(tdName, tdPages, tdAccess);
          mappingsBody.append(row);
        }
      }
    }

    if (citationsEl) {
      citationsEl.replaceChildren();
      for (const cite of currentScenario.citations) {
        const li = document.createElement("li");
        li.className = "wb-citation";
        li.textContent = cite;
        citationsEl.append(li);
      }
    }

    if (panel) {
      panel.classList.remove("wb-pulse");
      void panel.offsetWidth;
      panel.classList.add("wb-pulse");
    }
  };

  const select = (tab: HTMLButtonElement, moveFocus: boolean): void => {
    const match = workbenchScenarios.find((s) => s.id === tab.dataset["wbTab"]);
    if (!match) return;
    currentScenario = match;
    render();
    if (moveFocus) tab.focus();
  };

  for (const tab of tabs) {
    tab.addEventListener("click", () => select(tab, false));
  }

  // Teclado del patrón de pestañas ARIA: flechas, Inicio y Fin.
  tabs[0]?.parentElement?.addEventListener("keydown", (event: KeyboardEvent) => {
    const current = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (current >= last ? 0 : current + 1)
      : event.key === "ArrowLeft" ? (current <= 0 ? last : current - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : -1;
    const target = tabs[next];
    if (!target) return;
    event.preventDefault();
    select(target, true);
  });

  modeToggle?.addEventListener("change", () => {
    showPseudonymization = modeToggle.checked;
    render();
  });
}
