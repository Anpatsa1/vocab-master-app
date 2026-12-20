import { describe, expect, it } from "vitest";
import { sortWordsAlphabetically, validateWord } from "../src/lib/wordUtils.js";

describe("VocabMaster validation and sorting (Variant 15)", () => {
  // 1. Правильні дані
  it("validateWord_ValidNewWord_ReturnsTrue", () => {
    // Arrange
    const existing = [{ id: "1", word: "Book", translation: "Книга" }];
    const newWord = { word: "Resilient", translation: "Стійкий" };

    // Act
    const result = validateWord(newWord, existing);

    // Assert
    expect(result.valid).toBe(true);
    expect(result.error).toBe("");
  });

  // 2. Правильні дані (редагування того самого слова з іншим перекладом)
  it("validateWord_EditingSameWord_ReturnsTrue", () => {
    // Arrange
    const existing = [{ id: "1", word: "Apple", translation: "Яблуко" }];
    const edited = { word: "apple", translation: "Яблучко" };

    // Act
    const result = validateWord(edited, existing, "1");

    // Assert
    expect(result.valid).toBe(true);
  });

  // 3. Крайовий випадок 1: повторне слово з іншим регістром (Apple і apple)
  it("validateWord_DuplicateWordDifferentCase_ReturnsFalse", () => {
    // Arrange
    const existing = [{ id: "1", word: "Apple", translation: "Яблуко" }];
    const duplicate = { word: "apple", translation: "Яблуко" };

    // Act
    const result = validateWord(duplicate, existing);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.error).toContain("вже є у словнику");
  });

  // 4. Крайовий випадок 2: порожній переклад
  it("validateWord_EmptyTranslation_ReturnsFalse", () => {
    // Arrange
    const invalidWord = { word: "Travel", translation: "   " };

    // Act
    const result = validateWord(invalidWord, []);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.error).toBe("Переклад є обов’язковим.");
  });

  // 5. Тест сортування: слова стоять за абеткою
  it("sortWordsAlphabetically_UnsortedList_ReturnsAlphabeticalOrder", () => {
    // Arrange
    const words = [
      { id: "1", word: "zebra" },
      { id: "2", word: "Apple" },
      { id: "3", word: "mango" },
    ];

    // Act
    const sorted = sortWordsAlphabetically(words);

    // Assert
    expect(sorted.map((w) => w.word)).toEqual(["Apple", "mango", "zebra"]);
  });
});