import { useLocale } from "./locale";
import { useState, type FormEvent } from "react";
import { contactEndpoint } from "../contactEndpoint";

export default function ContactForm() {
  const { t } = useLocale();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (status === "sending") return;

    const fields = new FormData(form);
    const message = String(fields.get("message") ?? "").trim();
    if (!message) {
      const input = form.elements.namedItem("message") as HTMLTextAreaElement;
      input.setCustomValidity(t("Write a message before sending.", "请先填写留言。"));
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
      if (!response.ok) throw new Error("Message request failed");
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="folio-contact-form" onSubmit={sendMessage}>
      <fieldset disabled={status === "sending"}>
        <legend>{t("Leave a message", "给我留言")} </legend>
        <div className="folio-contact-fields">
          <label><span>{t("Name", "姓名")} <small>{t("(optional)", "（选填）")} </small></span><input name="name" autoComplete="name" maxLength={100} /></label>
          <label><span>{t("Email", "邮箱")} <small>{t("(for a reply)", "（用于回复）")} </small></span><input name="email" type="email" autoComplete="email" maxLength={254} /></label>
        </div>
        <label>{t("Message", "留言")} <textarea name="message" rows={2} maxLength={4000} required onInput={(event) => event.currentTarget.setCustomValidity("")} /></label>
        <button className="folio-button" type="submit">{status === "sending" ? t("Sending…", "发送中…") : t("Send message", "发送留言")}</button>
      </fieldset>
      <p className="folio-form-status" role="status">
        {status === "sent" && t("Thanks for reaching out. Your message was sent.", "留言已发送，谢谢你联系我。")}
        {status === "error" && t("I couldn’t send your message. Try again or use the email link.", "留言发送失败，请重试或直接给我发邮件。")}
      </p>
    </form>
  );
}
