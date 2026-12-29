import { useState } from "react";
import { commentAPI } from "../services/api";
import { useFeedback } from "../ui/feedback";
import { problemText } from "../lib/hooks";
import { Avatar } from "../ui";

function countComments(comments) {
  return comments.reduce((n, c) => n + 1 + countComments(c.replies || []), 0);
}

function addReply(comments, parentUid, reply) {
  return comments.map((c) =>
    c.uid === parentUid
      ? { ...c, replies: [...(c.replies || []), reply] }
      : { ...c, replies: addReply(c.replies || [], parentUid, reply) }
  );
}

function ago(iso) {
  // the server sends UTC without saying so
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  const minutes = Math.floor((Date.now() - date) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  if (minutes < 2880) return "Yesterday";
  if (minutes < 10080) return `${Math.floor(minutes / 1440)} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function Composer({ label, button, autoFocus, onSend, onCancel }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const { toast } = useFeedback();

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSend(text.trim());
      setText("");
    } catch (err) {
      toast(problemText(err, "Your comment didn't post. Try again."), "bad");
    }
    setSending(false);
  };

  return (
    <form className="composer" onSubmit={send}>
      <textarea
        className="input"
        rows={2}
        aria-label={label}
        placeholder={label}
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="form-actions">
        <button className="btn btn-main" disabled={sending || !text.trim()}>
          {sending ? "Posting" : button}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Comment({ comment, onReply }) {
  const [replying, setReplying] = useState(false);
  return (
    <li className="comment">
      <Avatar name={comment.user_name} size={36} />
      <div className="comment-body">
        <p className="comment-by">
          <strong>{comment.user_name}</strong>{" "}
          <span className="muted small">{ago(comment.created_at)}</span>
        </p>
        <p className="comment-text">{comment.content}</p>
        {replying ? (
          <Composer
            label={`Reply to ${comment.user_name}`}
            button="Post reply"
            autoFocus
            onCancel={() => setReplying(false)}
            onSend={async (text) => {
              await onReply(comment.uid, text);
              setReplying(false);
            }}
          />
        ) : (
          <button
            type="button"
            className="reply-button"
            onClick={() => setReplying(true)}
          >
            Reply
          </button>
        )}
      </div>
      {comment.replies?.length > 0 && (
        <ul className="replies">
          {comment.replies.map((reply) => (
            <Comment key={reply.uid} comment={reply} onReply={onReply} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Discussion({ eventUid, comments, onChange }) {
  const total = countComments(comments);
  const post = async (content) => {
    const { data } = await commentAPI.create({ event_uid: eventUid, content });
    onChange((all) => [data, ...all]);
  };
  const reply = async (parentUid, content) => {
    const { data } = await commentAPI.reply(parentUid, { content });
    onChange((all) => addReply(all, parentUid, data));
  };

  return (
    <section className="discussion">
      <h2>{total ? `Discussion (${total})` : "Discussion"}</h2>
      <Composer label="Ask a question or say hello" button="Post" onSend={post} />
      {total ? (
        <ul>
          {comments.map((c) => (
            <Comment key={c.uid} comment={c} onReply={reply} />
          ))}
        </ul>
      ) : (
        <p className="muted">No comments yet. Yours can be the first.</p>
      )}
    </section>
  );
}
