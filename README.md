# Exam Library

**[Open Exam Library online](https://tareq707.github.io/Exam-Library/)** — No download or account required.

Turn study notes into practice exams and flashcards. Exam Library runs in your browser and works offline without an account.

## Run locally

1. Extract the entire ZIP.
2. Double-click **OPEN EXAM LIBRARY.html**.

Keep the launcher next to the `docs` folder. No installation is required.

Choose **General IT Mock Exam** to try 10 questions. **Practice** gives feedback after each question. **Exam** shows answers and explanations at the end. You can shuffle questions, flag difficult ones, and review mistakes.

Select **Resume** to pick up where you left off, or select the exam title to start a new attempt. Use the note icon to save a reminder. **Finish** lets you revisit unanswered and flagged questions before scoring.

## Add your own questions

Choose **Import** to load an exam or an Anki deck (`.apkg`). To create an exam, start with a [CSV](templates/exam-template.csv), [TSV](templates/exam-template.tsv), [TXT](templates/exam-template.txt), or [JSON](templates/exam-template.json) template.

You can also give an AI tool your notes and a template with this prompt.

> Create 20 questions from my notes. Follow the template and explain why each answer choice is right or wrong. Return the same file format.

## Back up your library

Exams and progress stay in your browser. Before switching devices or clearing browser data, choose **Settings → Library tools → Save backup**. **Restore backup** replaces the current library.

## Project folders

- [docs/](docs/) contains the app and all files needed for hosting.
- [templates/](templates/) contains sample import files for the same 10 mock questions.
- [developer/](developer/) contains build scripts and tests.
