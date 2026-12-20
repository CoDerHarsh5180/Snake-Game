import nodemailer, { type Transporter } from 'nodemailer'

export interface Mailer {
    send(to: string, subject: string, text: string): Promise<void>;
}

let transport: Transporter | undefined

function getTransport(): Transporter {
    if (!transport) {
        const port = Number(process.env.SMTP_PORT ?? 587)
        transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
            auth: process.env.SMTP_USER
                ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
                : undefined,
        })
    }
    return transport
}

export const mailer: Mailer = {
    async send(to, subject, text) {
        if (!process.env.SMTP_HOST) {
            console.log(`\n--- email to ${to} ---\n${subject}\n\n${text}\n---------------------\n`);
            return
        }
        await getTransport().sendMail({
            from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
            to,
            subject,
            text,
        })
    },
};
