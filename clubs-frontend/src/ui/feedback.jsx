import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, CircleAlert } from "lucide-react";

const FeedbackContext = createContext(null);

/* One place for short messages and yes/no questions, in place of the
   browser's own alert() and confirm() boxes. */
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const dialog = useRef(null);
  const nextId = useRef(0);

  const toast = useCallback((text, kind = "good") => {
    const id = ++nextId.current;
    setToasts((all) => [...all.slice(-2), { id, text, kind }]);
    setTimeout(
      () => setToasts((all) => all.filter((t) => t.id !== id)),
      kind === "bad" ? 7000 : 4000
    );
  }, []);

  const ask = useCallback(
    (details) =>
      new Promise((resolve) => setQuestion({ ...details, resolve })),
    []
  );

  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);

  const answer = (value) => {
    question?.resolve(value);
    dialog.current?.close();
    setQuestion(null);
  };

  const value = useMemo(() => ({ toast, ask }), [toast, ask]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {question && (
        <dialog
          ref={dialog}
          className="confirm"
          aria-labelledby="question-title"
          onCancel={(e) => {
            e.preventDefault();
            answer(false);
          }}
        >
          <h2 id="question-title">{question.title}</h2>
          <p>{question.text}</p>
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => answer(false)}>
              {question.no || "Cancel"}
            </button>
            <button
              type="button"
              className={`btn ${question.danger ? "btn-danger" : "btn-main"}`}
              onClick={() => answer(true)}
            >
              {question.yes}
            </button>
          </div>
        </dialog>
      )}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.kind === "bad" ? (
              <CircleAlert size={18} aria-hidden="true" />
            ) : (
              <Check size={18} aria-hidden="true" />
            )}
            {t.text}
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  return useContext(FeedbackContext);
}
