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

export function initWorkbench(root: HTMLElement): void {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-wb-tab]"));
  const modeToggle = root.querySelector<HTMLInputElement>("[data-wb-mode]");
  const modeLabel = root.querySelector<HTMLElement>("[data-wb-mode-label]");
  const notebookEl = root.querySelector<HTMLElement>("[data-wb-notebook]");
  const mappingsBody = root.querySelector<HTMLTableSectionElement>("[data-wb-mappings]");
  const questionRoleEl = root.querySelector<HTMLElement>("[data-wb-q-role]");
  const questionEl = root.querySelector<HTMLElement>("[data-wb-question]");
  const answerEl = root.querySelector<HTMLElement>("[data-wb-answer]");
  const citationsEl = root.querySelector<HTMLUListElement>("[data-wb-citations]");

  if (tabs.length === 0) return;

  let currentScenario: WorkbenchScenario = workbenchScenarios[0]!;
  let showModelView = modeToggle ? modeToggle.checked : true;

  const render = (): void => {
    for (const tab of tabs) {
      const selected = tab.dataset["wbTab"] === currentScenario.id;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    }

    if (modeLabel) {
      modeLabel.textContent = showModelView
        ? "Vista del modelo: seudonimizada"
        : "Vista del equipo: reidentificada en local";
    }

    if (notebookEl) {
      notebookEl.textContent = currentScenario.notebook;
    }

    if (questionRoleEl) {
      questionRoleEl.textContent = showModelView
        ? "Entrada recibida por el modelo local"
        : "Pregunta formulada por el equipo autorizado";
    }

    if (questionEl) {
      renderHighlightedNodes(
        questionEl,
        showModelView ? currentScenario.questionModel : currentScenario.questionTeam,
      );
    }

    if (answerEl) {
      renderHighlightedNodes(
        answerEl,
        showModelView ? currentScenario.answerModel : currentScenario.answerTeam,
      );
    }

    if (mappingsBody) {
      mappingsBody.replaceChildren();
      for (const item of currentScenario.mappings) {
        const row = document.createElement("tr");

        const tdOrig = document.createElement("td");
        tdOrig.className = "wb-original";
        tdOrig.textContent = item.original;

        const tdArrow = document.createElement("td");
        tdArrow.className = "wb-arrow";
        tdArrow.setAttribute("aria-hidden", "true");
        tdArrow.textContent = "→";

        const tdToken = document.createElement("td");
        const mark = document.createElement("mark");
        mark.className = "pii-token";
        mark.textContent = item.token;
        tdToken.append(mark);

        const tdCat = document.createElement("td");
        tdCat.className = "wb-cat";
        tdCat.textContent = item.category;

        row.append(tdOrig, tdArrow, tdToken, tdCat);
        mappingsBody.append(row);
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
  };

  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      const targetId = tab.dataset["wbTab"];
      const match = workbenchScenarios.find((s) => s.id === targetId);
      if (match) {
        currentScenario = match;
        render();
      }
    });
  }

  modeToggle?.addEventListener("change", () => {
    showModelView = modeToggle.checked;
    render();
  });
}
