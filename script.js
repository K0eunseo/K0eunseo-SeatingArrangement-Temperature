"use strict";

const ITEM_COUNT = 30;

/*
 * 허용되는 숫자:
 * 0, 12, 5.2, 99.9 등
 *
 * 허용되지 않는 숫자:
 * 음수, 100 이상, 소수점 둘째 자리 이상
 */
const FLOAT_PATTERN = /^(?:\d{1,2})(?:\.\d)?$/;
const KOREAN_PATTERN = /^[가-힣]{1,4}$/;

const pages = [...document.querySelectorAll(".page")];

const float1Grid = document.querySelector("#float1Grid");
const itemGrid = document.querySelector("#itemGrid");
const resultGrid = document.querySelector("#resultGrid");

const page1Message = document.querySelector("#page1Message");
const page2Message = document.querySelector("#page2Message");

createFloat1Inputs();
createPage2Inputs();
createEmptyResults();

/*
 * 1페이지 → 2페이지
 */
document
  .querySelector("#toPage2Button")
  .addEventListener("click", () => {
    if (!validateFloat1Inputs()) {
      return;
    }

    page1Message.textContent = "";
    showPage("page2");
  });

/*
 * 2페이지 → 3페이지
 */
document
  .querySelector("#toPage3Button")
  .addEventListener("click", () => {
    /*
     * 사용자가 2페이지에 갔다가 다시 1페이지로 돌아가
     * 잘못된 값을 입력했을 가능성도 다시 검사한다.
     */
    if (!validateFloat1Inputs()) {
      page2Message.textContent =
        "1페이지에 올바르지 않은 숫자가 있습니다. " +
        "1페이지로 돌아가 확인해 주세요.";

      return;
    }

    const validation = validatePage2Inputs();

    if (!validation.valid) {
      return;
    }

    const float1Values = getEnteredFloat1Values();

    /*
     * float1과 float2의 입력 개수 검사
     */
    if (float1Values.length !== validation.items.length) {
      page2Message.textContent =
        `float1은 ${float1Values.length}개, ` +
        `float2는 ${validation.items.length}개입니다. ` +
        "입력 개수를 같게 해주세요.";

      return;
    }

    page2Message.textContent = "";

    /*
     * 3페이지로 이동할 때마다 새로 계산한다.
     * 같은 최소 오차 결과가 있으면 무작위 결과가 만들어진다.
     */
    const assignments = findMinimumErrorAssignment(
      float1Values,
      validation.items
    );

    renderResults(assignments);
    showPage("page3");
  });

/*
 * 이전 페이지 버튼
 */
document.querySelectorAll(".back-button").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.target);
  });
});

/*
 * 1페이지 숫자 입력칸 30개 생성
 */
function createFloat1Inputs() {
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < ITEM_COUNT; index += 1) {
    const input = document.createElement("input");

    input.className = "float1-input";
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.maxLength = 4;

    input.setAttribute(
      "aria-label",
      `float1 ${index + 1}`
    );

    input.addEventListener("input", () => {
      input.value = sanitizeFloatText(input.value);
      input.classList.remove("invalid");
      page1Message.textContent = "";
    });

    fragment.append(input);
  }

  float1Grid.append(fragment);
}

/*
 * 2페이지 항목 30개 생성
 */
function createPage2Inputs() {
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < ITEM_COUNT; index += 1) {
    const item = document.createElement("div");
    item.className = "input-item";

    /*
     * 고정 번호
     */
    const number = document.createElement("span");

    number.className = "item-number";
    number.textContent = String(index + 1);

    /*
     * 한글 입력칸
     */
    const stringInput = document.createElement("input");

    stringInput.className = "string-input";
    stringInput.type = "text";
    stringInput.autocomplete = "off";
    stringInput.maxLength = 4;

    stringInput.setAttribute(
      "aria-label",
      `${index + 1}번 한글`
    );

    /*
     * 한글 입력기의 문자 조합을 방해하지 않도록
     * 입력 중에는 강제로 문자를 지우지 않는다.
     * 완료 버튼을 누를 때 한글인지 검사한다.
     */
    stringInput.addEventListener("input", () => {
      clearPage2Error(item);
    });

    /*
     * float2 입력칸
     */
    const floatInput = document.createElement("input");

    floatInput.className = "float2-input";
    floatInput.type = "text";
    floatInput.inputMode = "decimal";
    floatInput.autocomplete = "off";
    floatInput.maxLength = 4;

    floatInput.setAttribute(
      "aria-label",
      `${index + 1}번 float2`
    );

    floatInput.addEventListener("input", () => {
      floatInput.value = sanitizeFloatText(floatInput.value);
      clearPage2Error(item);
    });

    item.append(
      number,
      stringInput,
      floatInput
    );

    fragment.append(item);
  }

  itemGrid.append(fragment);
}

/*
 * 처음에는 3페이지에 빈 결과칸 30개 표시
 */
function createEmptyResults() {
  renderResults([]);
}

/*
 * 숫자 입력 중 숫자와 소수점 이외의 문자 제거
 */
function sanitizeFloatText(value) {
  const filtered = value.replace(/[^\d.]/g, "");

  const [
    integerPart = "",
    ...decimalParts
  ] = filtered.split(".");

  /*
   * 정수 부분은 최대 두 자리
   */
  const integer = integerPart.slice(0, 2);

  /*
   * 소수점이 없으면 정수 그대로 반환
   */
  if (decimalParts.length === 0) {
    return integer;
  }

  /*
   * 소수 부분은 최대 한 자리
   */
  return `${integer}.${decimalParts.join("").slice(0, 1)}`;
}

/*
 * 숫자 유효성 검사
 */
function isValidFloatText(value) {
  if (!FLOAT_PATTERN.test(value)) {
    return false;
  }

  const number = Number.parseFloat(value);

  return (
    Number.isFinite(number) &&
    number >= 0 &&
    number <= 99.9
  );
}

/*
 * 1페이지 입력 검사
 *
 * 빈칸은 허용한다.
 * 값이 있다면 0~99.9 형식이어야 한다.
 */
function validateFloat1Inputs() {
  let valid = true;

  const inputs = [
    ...document.querySelectorAll(".float1-input")
  ];

  inputs.forEach((input) => {
    const value = input.value.trim();

    const inputIsValid =
      value === "" || isValidFloatText(value);

    input.classList.toggle(
      "invalid",
      !inputIsValid
    );

    valid = valid && inputIsValid;
  });

  page1Message.textContent = valid
    ? ""
    : "숫자는 0~99.9 범위에서 정수 또는 소수점 한 자리로 입력해 주세요.";

  return valid;
}

/*
 * 2페이지 입력 검사
 */
function validatePage2Inputs() {
  let valid = true;
  const completedItems = [];

  const rows = [
    ...document.querySelectorAll(".input-item")
  ];

  rows.forEach((row, index) => {
    const stringInput =
      row.querySelector(".string-input");

    const floatInput =
      row.querySelector(".float2-input");

    const stringValue =
      stringInput.value.trim();

    const floatValue =
      floatInput.value.trim();

    /*
     * 두 칸이 모두 비어 있으면 사용하지 않는 항목
     */
    const bothEmpty =
      stringValue === "" && floatValue === "";

    /*
     * 두 칸이 모두 입력되어야 완성된 항목
     */
    const bothFilled =
      stringValue !== "" && floatValue !== "";

    const stringIsValid =
      bothEmpty ||
      (
        bothFilled &&
        KOREAN_PATTERN.test(stringValue)
      );

    const floatIsValid =
      bothEmpty ||
      (
        bothFilled &&
        isValidFloatText(floatValue)
      );

    stringInput.classList.toggle(
      "invalid",
      !stringIsValid
    );

    floatInput.classList.toggle(
      "invalid",
      !floatIsValid
    );

    if (!stringIsValid || !floatIsValid) {
      valid = false;
      return;
    }

    if (bothFilled) {
      completedItems.push({
        originalNumber: index + 1,
        string: stringValue,
        value: Number.parseFloat(floatValue),
        displayValue: formatFloat(floatValue)
      });
    }
  });

  page2Message.textContent = valid
    ? ""
    : "각 항목에는 한글 1~4글자와 숫자를 함께 입력하거나, 둘 다 비워 두세요.";

  return {
    valid,
    items: completedItems
  };
}

/*
 * 2페이지 입력 오류 표시 해제
 */
function clearPage2Error(row) {
  row.querySelectorAll("input").forEach((input) => {
    input.classList.remove("invalid");
  });

  page2Message.textContent = "";
}

/*
 * 1페이지에서 실제로 입력된 값만 가져온다.
 *
 * slotIndex는 입력칸의 원래 위치이다.
 */
function getEnteredFloat1Values() {
  return [
    ...document.querySelectorAll(".float1-input")
  ]
    .map((input, slotIndex) => ({
      slotIndex,
      value:
        input.value.trim() === ""
          ? null
          : Number.parseFloat(input.value)
    }))
    .filter((entry) => entry.value !== null);
}

/*
 * 전체 오차 제곱의 합이 최소가 되는 배정
 */
function findMinimumErrorAssignment(
  float1Values,
  page2Items
) {
  /*
   * 실수 직선 위에서 제곱 오차의 합을 최소화하려면
   * float1과 float2를 각각 오름차순으로 정렬한 뒤
   * 같은 순서끼리 연결하면 된다.
   *
   * 동일한 값은 먼저 무작위로 섞는다.
   * 따라서 최소 오차가 같은 배정이 여러 개라면
   * 3페이지로 이동할 때마다 결과가 달라질 수 있다.
   */
  const sortedFloat1 = shuffle(
    [...float1Values]
  ).sort((a, b) => a.value - b.value);

  const sortedItems = shuffle(
    [...page2Items]
  ).sort((a, b) => a.value - b.value);

  /*
   * 입력되지 않은 float1 위치는 null로 유지한다.
   */
  const assignments =
    Array(ITEM_COUNT).fill(null);

  sortedFloat1.forEach((float1, index) => {
    assignments[float1.slotIndex] =
      sortedItems[index];
  });

  return assignments;
}

/*
 * 배열 무작위 섞기
 */
function shuffle(values) {
  for (
    let index = values.length - 1;
    index > 0;
    index -= 1
  ) {
    const randomIndex =
      Math.floor(Math.random() * (index + 1));

    [
      values[index],
      values[randomIndex]
    ] = [
      values[randomIndex],
      values[index]
    ];
  }

  return values;
}

/*
 * 3페이지 결과 표시
 */
function renderResults(assignments) {
  resultGrid.replaceChildren();

  const fragment =
    document.createDocumentFragment();

  for (let index = 0; index < ITEM_COUNT; index += 1) {
    const assignment =
      assignments[index] ?? null;

    const item =
      document.createElement("div");

    item.className =
      `result-item${assignment ? "" : " empty-result"}`;

    /*
     * 2페이지의 원래 번호
     */
    const number =
      document.createElement("span");

    number.className = "result-number";
    number.textContent = assignment
      ? String(assignment.originalNumber)
      : "";

    /*
     * 한글 문자열
     */
    const stringValue =
      document.createElement("span");

    stringValue.className = "result-string";
    stringValue.textContent =
      assignment?.string ?? "";

    /*
     * float2 값
     */
    const floatValue =
      document.createElement("span");

    floatValue.className = "result-float";
    floatValue.textContent =
      assignment?.displayValue ?? "";

    item.append(
      number,
      stringValue,
      floatValue
    );

    fragment.append(item);
  }

  resultGrid.append(fragment);
}

/*
 * 정수로 입력해도 결과에서는 float 형태로 표시
 *
 * 예:
 * 12 → 12.0
 */
function formatFloat(value) {
  return Number.parseFloat(value).toFixed(1);
}

/*
 * 페이지 전환
 */
function showPage(pageId) {
  pages.forEach((page) => {
    page.classList.toggle(
      "active",
      page.id === pageId
    );
  });

  window.scrollTo({
    top: 0,
    behavior: "auto"
  });
}