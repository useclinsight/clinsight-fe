'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@clinsight/ui';
import { Check, LoaderCircle, X } from 'lucide-react';
import { updatePatientPasswordAction } from '@/actions/patient-profile';
import { PatientPasswordInput } from '@/components/PatientPasswordInput';
import { getPatientPasswordRules } from '@/schemas/patient-account';

export function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const rules = getPatientPasswordRules(next);
  const valid =
    Boolean(current) &&
    rules.every((rule) => rule.met) &&
    next === confirmation &&
    next.length <= 72;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || lock.current) return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      const result = await updatePatientPasswordAction({
        current_password: current,
        new_password: next,
        confirm_password: confirmation,
      });
      if (!result.success) setError(result.message);
    } catch {
      setError('Could not change password. Please check your details and try again.');
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={save} aria-busy={pending} className="space-y-5">
      {[
        {
          id: 'current-password',
          label: 'Current Password',
          value: current,
          change: setCurrent,
          autoComplete: 'current-password',
          placeholder: 'Enter your current password',
        },
        {
          id: 'new-password',
          label: 'New Password',
          value: next,
          change: setNext,
          autoComplete: 'new-password',
          placeholder: 'Enter your new password',
        },
        {
          id: 'confirm-password',
          label: 'Confirm New Password',
          value: confirmation,
          change: setConfirmation,
          autoComplete: 'new-password',
          placeholder: 'Confirm your new password',
        },
      ].map((field) => (
        <div key={field.id} className="space-y-2">
          <label htmlFor={field.id} className="block text-sm font-medium">
            {field.label}
          </label>
          <PatientPasswordInput
            id={field.id}
            passwordLabel={field.label}
            autoComplete={field.autoComplete}
            value={field.value}
            required
            maxLength={72}
            disabled={pending}
            placeholder={field.placeholder}
            onChange={(event) => {
              field.change(event.target.value);
              setError('');
            }}
            className="min-h-13 rounded-xl px-4 text-base"
          />
          {field.id === 'new-password' && next && (
            <ul className="grid gap-1.5 pt-1 text-xs">
              {rules.map(({ label, met }) => {
                const Icon = met ? Check : X;
                return (
                  <li
                    key={label}
                    className={
                      'flex items-center gap-2 ' + (met ? 'text-emerald-700' : 'text-[#767676]')
                    }
                  >
                    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                    {label}
                    <span className="sr-only">{met ? ' (met)' : ' (not met)'}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {field.id === 'confirm-password' && confirmation && confirmation !== next && (
            <p className="text-sm text-red-700">The passwords don’t match.</p>
          )}
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="brand"
        disabled={!valid || pending}
        className="mt-4 min-h-13 w-full gap-2 rounded-xl text-base font-semibold"
      >
        {pending && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
        {pending ? 'Changing password…' : 'Change Password'}
      </Button>
    </form>
  );
}
