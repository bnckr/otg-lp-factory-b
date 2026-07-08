'use client';

import { FormEvent, useState } from 'react';

export interface LeadData {
  name: string;
  email: string;
  phone: string;
}

interface LeadFormProps {
  onSubmitted: (data: LeadData) => void;
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 11;
}

export default function LeadForm({ onSubmitted }: LeadFormProps) {
  const [form, setForm] = useState<LeadData>({ name: '', email: '', phone: '' });
  const [errors, setErrors] = useState<Partial<LeadData>>({});
  const [submitted, setSubmitted] = useState(false); // trava reenvio duplicado

  function validate(): boolean {
    const newErrors: Partial<LeadData> = {};
    if (form.name.trim().length < 2) newErrors.name = 'Informe seu nome completo.';
    if (!isValidEmail(form.email)) newErrors.email = 'E-mail inválido.';
    if (!isValidPhone(form.phone)) newErrors.phone = 'Telefone inválido (DDD + número).';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitted) return; // proteção contra reenvio duplicado
    if (!validate()) return;

    setSubmitted(true);
    onSubmitted(form);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex max-w-[380px] flex-col gap-3 rounded-2xl border border-white/10 bg-panel p-6"
    >
      <div>
        <input
          type="text"
          placeholder="Nome completo"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="focus-ring w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white placeholder:text-white/30"
        />
        {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
      </div>

      <div>
        <input
          type="email"
          placeholder="E-mail"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="focus-ring w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white placeholder:text-white/30"
        />
        {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
      </div>

      <div>
        <input
          type="tel"
          placeholder="Telefone (com DDD)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="focus-ring w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white placeholder:text-white/30"
        />
        {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone}</p>}
      </div>

      <button
        type="submit"
        disabled={submitted}
        className="focus-ring mt-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-ink transition disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitted ? 'Enviado' : 'Continuar'}
      </button>
    </form>
  );
}
