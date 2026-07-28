// ============================================================================
// DAAA · Portale Normativo — Schema dati
// Copre: documenti, versioning, parsing gerarchico per paragrafi, embeddings
// (pgvector) per RAG, cross-reference, glossario, quiz/FAQ, utenti/permessi,
// audit log. Pensato per PostgreSQL 15+ con estensione pgvector.
// ============================================================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [vector]
}

// -------------------------------------------------------------------------
// UTENTI / AUTENTICAZIONE / PERMESSI
// -------------------------------------------------------------------------

enum Role {
  ADMIN        // gestione utenti, upload, eliminazione, backup, log
  EDITOR       // upload e modifica documenti
  VIEWER       // sola consultazione
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  passwordHash  String?
  role          Role      @default(VIEWER)
  createdAt     DateTime  @default(now())

  bookmarks     Bookmark[]
  history       ViewHistory[]
  uploads       Document[]        @relation("UploadedBy")
  auditLogs     AuditLog[]
  quizAttempts  QuizAttempt[]

  @@map("users")
}

// -------------------------------------------------------------------------
// DOCUMENTI
// -------------------------------------------------------------------------

enum DocumentCategory {
  AERP
  PTA
  SMA
  DIRETTIVA
  CIRCOLARE
  REGOLAMENTO
  MANUALE_TECNICO
  PUBBLICAZIONE_TECNICA
  ALTRO
}

enum DocumentStatus {
  IN_ELABORAZIONE   // upload avvenuto, parsing/indicizzazione in corso
  ATTIVO            // consultabile
  SUPERATO          // sostituito da una versione più recente
  ARCHIVIATO
}

model Document {
  id            String            @id @default(cuid())
  code          String            // es. "AER(EP).P-147"
  title         String            // es. "Aircraft Maintenance Training Organisations"
  category      DocumentCategory
  authority     String?           // es. "Ministero della Difesa - DAAA"
  edition       String?           // es. "Edizione 9 aprile 2018"
  status        DocumentStatus    @default(IN_ELABORAZIONE)
  language      String            @default("it")
  originalFile  String            // path/URL del file originale
  fileType      String            // pdf | docx | xlsx | txt | rtf
  pageCount     Int?
  checksum      String?           // per rilevare duplicati/aggiornamenti

  uploadedById  String?
  uploadedBy    User?             @relation("UploadedBy", fields: [uploadedById], references: [id])

  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt

  sections      Section[]
  versions      DocumentVersion[]
  summaries     DocumentSummary?
  bookmarks     Bookmark[]
  viewHistory   ViewHistory[]
  glossaryTerms GlossaryTerm[]
  outgoingRefs  CrossReference[]  @relation("SourceDocument")
  incomingRefs  CrossReference[]  @relation("TargetDocument")

  @@index([code])
  @@index([category])
  @@map("documents")
}

// Storico versioni + confronto/diff
model DocumentVersion {
  id            String    @id @default(cuid())
  documentId    String
  document      Document  @relation(fields: [documentId], references: [id], onDelete: Cascade)
  versionLabel  String    // es. "Emendamento 0", "Edition 1.1"
  changeReason  String?
  diffSummary   String?   // testo generato (AI) delle differenze rispetto alla versione precedente
  filePath      String
  createdAt     DateTime  @default(now())

  @@map("document_versions")
}

// Riassunti AI a livello di intero documento
model DocumentSummary {
  id              String    @id @default(cuid())
  documentId      String    @unique
  document        Document  @relation(fields: [documentId], references: [id], onDelete: Cascade)
  shortSummary    String
  detailedSummary String
  objectives      String?
  scope           String?
  procedures      String?
  roles           String?
  deadlines       String?
  checklist       Json?     // array di stringhe
  mindMap         Json?     // struttura ad albero {label, children[]}
  generatedAt     DateTime  @default(now())

  @@map("document_summaries")
}

// -------------------------------------------------------------------------
// SEZIONI / PARAGRAFI — l'unità atomica di indicizzazione
// -------------------------------------------------------------------------

enum SectionKind {
  CHAPTER
  TITLE
  SUBTITLE
  PARAGRAPH
  SUBPARAGRAPH
  ATTACHMENT
  APPENDIX
  ANNEX
  FIGURE
  TABLE
  NOTE
}

model Section {
  id            String        @id @default(cuid())
  documentId    String
  document      Document      @relation(fields: [documentId], references: [id], onDelete: Cascade)

  parentId      String?
  parent        Section?      @relation("SectionTree", fields: [parentId], references: [id], onDelete: Cascade)
  children      Section[]     @relation("SectionTree")

  kind          SectionKind
  number        String        // es. "147.A.100", "3.2.1"
  title         String
  level         Int           // profondità gerarchica (1=capitolo, 2=paragrafo, 3=sottoparagrafo...)
  orderIndex    Int           // ordine di lettura nel documento
  page          String?

  fullText      String        // testo integrale del paragrafo
  keywords      String[]      @default([])
  topics        String[]      @default([])

  // --- Materiale AI generato per la scheda paragrafo ---
  aiSummary         String?
  simpleExplanation String?
  technicalNotes    String?
  purpose           String?
  appliesWhen       String?
  appliesWho        String?
  exceptions        String?
  operatingSteps    Json?     // array di step (procedure operative)
  commonErrors      Json?
  flowchart         Json?     // rappresentazione a nodi/archi per diagramma di flusso
  conceptMap        Json?

  embedding     Unsupported("vector(1536)")?  // embedding per ricerca semantica (RAG)

  faqs          Faq[]
  quizQuestions QuizQuestion[]
  bookmarks     Bookmark[]
  viewHistory   ViewHistory[]
  outgoingRefs  CrossReference[] @relation("SourceSection")
  incomingRefs  CrossReference[] @relation("TargetSection")

  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  @@unique([documentId, number])
  @@index([documentId, level])
  @@map("sections")
}

// -------------------------------------------------------------------------
// CROSS-REFERENCE — collegamenti tra norme/documenti/paragrafi
// -------------------------------------------------------------------------

enum CrossReferenceType {
  CITES              // il paragrafo sorgente cita esplicitamente il target
  AMENDS             // il documento sorgente modifica il target
  SUPERSEDES         // il documento sorgente sostituisce il target
  RELATED_TOPIC      // correlazione tematica individuata dal sistema (semantica)
}

model CrossReference {
  id                String              @id @default(cuid())

  sourceDocumentId  String
  sourceDocument    Document            @relation("SourceDocument", fields: [sourceDocumentId], references: [id], onDelete: Cascade)
  sourceSectionId   String?
  sourceSection     Section?            @relation("SourceSection", fields: [sourceSectionId], references: [id], onDelete: Cascade)

  targetDocumentId  String?
  targetDocument    Document?           @relation("TargetDocument", fields: [targetDocumentId], references: [id])
  targetSectionId   String?
  targetSection     Section?            @relation("TargetSection", fields: [targetSectionId], references: [id])

  // riferimento "libero" quando il documento target non è (ancora) in archivio
  targetLabel       String?             // es. "AER(EP).P-66", "EMAR 66.A.45"

  type              CrossReferenceType  @default(CITES)
  confidence        Float               @default(1.0) // 1.0 = esplicito nel testo, <1.0 = suggerito da similarità AI

  @@map("cross_references")
}

// -------------------------------------------------------------------------
// GLOSSARIO
// -------------------------------------------------------------------------

model GlossaryTerm {
  id          String    @id @default(cuid())
  documentId  String?
  document    Document? @relation(fields: [documentId], references: [id])
  term        String
  isAcronym   Boolean   @default(false)
  definition  String

  @@unique([documentId, term])
  @@map("glossary_terms")
}

// -------------------------------------------------------------------------
// FAQ / QUIZ
// -------------------------------------------------------------------------

model Faq {
  id          String   @id @default(cuid())
  sectionId   String
  section     Section  @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  question    String
  answer      String
  generatedByAi Boolean @default(true)

  @@map("faqs")
}

enum QuizQuestionType {
  MULTIPLE_CHOICE
  TRUE_FALSE
  OPEN
}

model QuizQuestion {
  id            String            @id @default(cuid())
  sectionId     String
  section       Section           @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  type          QuizQuestionType
  prompt        String
  options       Json?             // per MULTIPLE_CHOICE: [{label, correct}]
  correctAnswer String?           // per TRUE_FALSE / OPEN
  explanation   String?

  attempts      QuizAttempt[]

  @@map("quiz_questions")
}

model QuizAttempt {
  id          String        @id @default(cuid())
  userId      String
  user        User          @relation(fields: [userId], references: [id])
  questionId  String
  question    QuizQuestion  @relation(fields: [questionId], references: [id])
  givenAnswer String
  isCorrect   Boolean
  answeredAt  DateTime      @default(now())

  @@map("quiz_attempts")
}

// -------------------------------------------------------------------------
// PREFERITI / CRONOLOGIA / AUDIT LOG
// -------------------------------------------------------------------------

model Bookmark {
  id          String    @id @default(cuid())
  userId      String
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  documentId  String?
  document    Document? @relation(fields: [documentId], references: [id], onDelete: Cascade)
  sectionId   String?
  section     Section?  @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  createdAt   DateTime  @default(now())

  @@map("bookmarks")
}

model ViewHistory {
  id          String    @id @default(cuid())
  userId      String
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  documentId  String
  document    Document  @relation(fields: [documentId], references: [id], onDelete: Cascade)
  sectionId   String?
  section     Section?  @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  viewedAt    DateTime  @default(now())

  @@map("view_history")
}

model AuditLog {
  id          String    @id @default(cuid())
  userId      String?
  user        User?     @relation(fields: [userId], references: [id])
  action      String    // es. "DOCUMENT_UPLOAD", "DOCUMENT_DELETE", "LOGIN", "ROLE_CHANGE"
  targetType  String?   // es. "Document", "User"
  targetId    String?
  metadata    Json?
  createdAt   DateTime  @default(now())

  @@map("audit_logs")
}

// -------------------------------------------------------------------------
// CHAT AI (cronologia conversazioni con l'assistente RAG)
// -------------------------------------------------------------------------

model ChatSession {
  id          String        @id @default(cuid())
  userId      String?
  title       String?
  createdAt   DateTime      @default(now())
  messages    ChatMessage[]

  @@map("chat_sessions")
}

enum ChatRole {
  USER
  ASSISTANT
}

model ChatMessage {
  id            String       @id @default(cuid())
  sessionId     String
  session       ChatSession  @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  role          ChatRole
  content       String
  citations     Json?        // [{documentCode, sectionNumber, sectionTitle, page}]
  createdAt     DateTime     @default(now())

  @@map("chat_messages")
}
