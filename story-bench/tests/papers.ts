/** Invented papers for the tests. They have the same layout as the real ones, and no story of mine. */
export const PAPERS = [
  { path: "chapters/01-draft.md", text: `# Chapter 1: "A Test Title"\n\nFirst draft. Not approved.\n\n---\n\n## PART 1. THE FIRST PART\n\n**Page 1**\n\nA small dock. A sign: OPEN.\n\nVIOLA (loud): Hello?\n\nA WOMAN, in French: *Oui.*\n\n**Page 2**\n\nVIOLA has a notebook.\n\nBlack.\n\n---\n\n## PART 2. THE END\n\n**Page 3**\n\nRADIO: kssh\n\n> *Dear diary.*\n>\n> *Bye.*\n\n---\n\n**END OF CHAPTER 1**\n` },
  { path: "chapters/01-blueprint.md", text: `# Chapter 1: blueprint\n\nStatus: DRAFT.\n\n## 1. People\n\n| Person | Role |\n|---|---|\n| Viola, 10 | Asks |\n| Bruno* | An old dog |\n\n## 2. Scene plan\n\n| Part, pages | Where and when | What each person wants | What happens | Result |\n|---|---|---|---|---|\n| **1. INTRODUCE** 1-2 | Dock, morning | Viola: an answer. The dog: to sleep | They talk | Silence |\n| **2.** 3 | Nowhere | Peace | It ends | The end |\n\n**Cause chain:** one > two >\nthree.\n\n## 3. Clues planted\n\n| # | What the reader sees | What it seems to mean | What it really means | Page | Paid off |\n|---|---|---|---|---|---|\n| 1 | A test clue | Nothing | TEST SECRET | 1-2 | Day 1 |\n\n## 4. New story facts proposed\n1. A test fact\n   on two lines. \`[CHECK]\`\n` },
  { path: "tests/01-blind-test.md", text: `# Chapter 1: test\n\n| Reading | Text | Would continue |\n|---|---|---|\n| 1 | Page 1 | 7/10 |\n\n**What was weak**\n| Problem | Change |\n|---|---|\n| Slow | Faster |\n` },
];
/** The second layout: a narrator, dates, remarks, and a scene table without a place. */
export const PAPERS2 = [
  { path: "chapters/01-draft.md", text: `# Chapter 1: "A Test Title"\n\nVersion 2.\n\n---\n\n## PART 1. THE FIRST PART\n\n**Page 1**\n\n*Monday. Later.*\n\nA small dock.\n\nNARRATOR: A dry fact.\n\nNARRATOR: Another one.\n\nVIOLA: Hello?\n\n**Page 2**\n\n*(The narrator is silent.)*\n\nA MACHINE: *Beep.*\n\n## PART 2. HOME\n\n**Page 3**\n\nBlack.\n` },
  { path: "chapters/01-blueprint.md", text: `# Chapter 1: blueprint\n\n## 1. Scene plan\n\n| Part, pages | What each person wants | What happens | Result |\n|---|---|---|---|\n| **1. INTRODUCE: the start** 1-2 | Rex: to sleep | They talk | Silence |\n| **2. RESOLVE, wrong note: home** 3 | Viola: rest | It ends | The end |\n\n**Cause chain:** one > two >\nthree.\n**Second chain:** four > five > six.\n\n## 2. Facts\n1. Rex the dog is old.\n` },
  { path: "tests/01-blind-test.md", text: `# The first test\n\nOld words.\n` },
  { path: "tests/01-blind-test-v2.md", text: `# The second test\n\n| Reader | Text | Would continue |\n|---|---|---|\n| 2, small | Full | 8.5/10 |\n` },
];
/** The two final versions of one chapter. The book is long enough for several pages. */
export const FINALS = [
  ...PAPERS,
  { path: "final/chapter-01-manga.md", text: `# Chapter 1: "A Test Title" (manga version)\n\nFinal test.\n\n## PART 1. THE FIRST PART\n\n**Page 1**\n\nA small dock.\n\nVIOLA: Final hello?\n` },
  { path: "final/chapter-01-book.md", text: `# Chapter 1: A Test Title\n\n## 1. The First Part\n\nIt *was* a "test".\n\n---\n\n${Array.from({ length: 60 }, (_, i) => `Line ${i + 1} is a plain sentence that is long enough to fill more than a single row of a page in a book of the usual size.`).join("\n\n")}\n\n---\n\n## 2. The Second Part\n\nHello again.\n\n> *Dear diary.*\n>\n> *Bye.*\n\n---\n\n**END OF CHAPTER 1**\n` },
];
