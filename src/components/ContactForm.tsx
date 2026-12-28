import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useLocale } from "../data/locale";
import { contactEndpoint } from "../data/contactEndpoint";

export default function ContactForm() {
  const { t } = useLocale();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (status === "sending") return;

    const fields = new FormData(form);
    const message = String(fields.get("message") ?? "").trim();
    if (!message) {
      const input = form.elements.namedItem("message") as HTMLTextAreaElement;
      input.setCustomValidity(t("Required", "请填写留言"));
      input.reportValidity();
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch(contactEndpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fields.get("name") ?? "").trim(),
          email: String(fields.get("email") ?? "").trim(),
          message,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error("Request failed");
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  function clearFeedback() {
    if (status === "sent" || status === "error") setStatus("idle");
  }

  return (
    <form className="nocturne-form" onSubmit={onSubmit}>
      <fieldset disabled={status === "sending"}>
        <div className="form-pair">
          <label>
            <span>{t("Name", "姓名")}</span>
            <input name="name" autoComplete="name" maxLength={100} onInput={clearFeedback} />
          </label>
          <label>
            <span>{t("Email", "邮箱")}</span>
            <input name="email" type="email" autoComplete="email" maxLength={254} onInput={clearFeedback} />
          </label>
        </div>
        <label>
          <span>{t("Message", "留言")}</span>
          <textarea
            name="message"
            rows={3}
            maxLength={4000}
            required
            onInput={(e) => {
              e.currentTarget.setCustomValidity("");
              clearFeedback();
            }}
          />
        </label>
        <button className="btn-submit" type="submit">
          <span>{status === "sending" ? t("Sending…", "发送中…") : t("Send", "发送")}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </fieldset>
      <p className="form-status" role="status" aria-live="polite">
        {status === "sent" && t("Sent.", "已发送。")}
        {status === "error" && t("Failed — please email directly.", "发送失败，请直接发邮件。")}
      </p>
    </form>
  );
}
