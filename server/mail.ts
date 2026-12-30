import nodemailer from 'nodemailer'
import type { Send } from './signin.ts'

/** Any email service that gives an SMTP address works: Resend, Brevo, a Gmail app password. */
export function mailer(url: string, from: string): Send {
  const t = nodemailer.createTransport(url)
  return async (to, link) => {
    await t.sendMail({
      from,
      to,
      subject: 'Your link to Tindi',
      text: `Here's your link to sign in to Tindi:\n\n${link}\n\nIt works once, for the next 20 minutes. If you didn't ask for it, you can ignore this email and nothing will happen.`,
      html: `<div style="font:17px/1.5 system-ui,sans-serif;color:#17122b;max-width:440px;margin:0 auto;padding:32px 20px"><p style="font-size:26px;font-weight:800;margin:0 0 12px">Come on in</p><p style="margin:0 0 24px">Tap the button to sign in to Tindi. It works once, for the next 20 minutes.</p><p style="margin:0 0 28px"><a href="${link}" style="display:inline-block;background:#6546ec;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:99px">Sign in to Tindi</a></p><p style="margin:0;color:#5f5a75;font-size:15px">Didn't ask for this? Ignore it and nothing will happen.</p></div>`,
    })
  }
}
