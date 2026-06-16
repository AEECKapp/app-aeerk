import React, { useState } from 'react';
import { UserPlus, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Input, { FileInput } from '../ui/Input';

export default function RegisterForm({ onBack }) {
  const { register, authError } = useAuth();
  const [step, setStep] = useState(1);
  const [showPwd, setShowPwd] = useState(false);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    firstName: '', lastName: '', phone: '', email: '', password: '', confirm: '',
  });

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  function validate() {
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'Prénom requis';
    if (!form.lastName.trim())  errs.lastName  = 'Nom requis';
    if (!form.phone.trim())     errs.phone     = 'Téléphone requis';
    if (!form.email.includes('@')) errs.email  = 'Email invalide';
    if (form.password.length < 6)  errs.password = 'Minimum 6 caractères';
    if (form.password !== form.confirm) errs.confirm = 'Les mots de passe ne correspondent pas';
    if (!file) errs.file = 'Pièce justificative requise';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleFileChange(e) {
    const f = e.target.files[0] || null;
    setFile(f);
    setFileUrl(null);
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, file: 'Fichier trop volumineux (max 3 Mo).' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setFileUrl(ev.target.result);
    reader.readAsDataURL(f);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    const ok = register({
      firstName:        form.firstName,
      lastName:         form.lastName,
      phone:            form.phone,
      email:            form.email,
      password:         form.password,
      justificatifName: file.name,
      justificatifUrl:  fileUrl,
    });
    if (ok) setStep(2);
  }

  if (step === 2) {
    return (
      <div className="flex flex-col items-center text-center gap-5 py-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
          <CheckCircle className="text-emerald-600" size={36} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">Inscription soumise !</h3>
          <p className="text-gray-500 text-sm mt-2 max-w-xs">
            Votre dossier est en attente de validation par le Bureau AEECK.
            Vous recevrez une confirmation dès approbation.
          </p>
        </div>
        <Button variant="outline" onClick={onBack} size="sm">
          <ArrowLeft size={15} /> Retour à la connexion
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Prénom" placeholder="" value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
        <Input label="Nom"    placeholder="" value={form.lastName}  onChange={set('lastName')}  error={errors.lastName} />
      </div>
      <Input label="Téléphone" placeholder="" value={form.phone} onChange={set('phone')} error={errors.phone} />
      <Input label="Email" placeholder="" type="email" value={form.email} onChange={set('email')} error={errors.email} />

      {/* Mot de passe */}
      <div className="relative">
        <Input
          label="Mot de passe"
          type={showPwd ? 'text' : 'password'}
          placeholder=""
          value={form.password}
          onChange={set('password')}
          error={errors.password}
        />
        <button
          type="button"
          onClick={() => setShowPwd(v => !v)}
          className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
        >
          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <Input label="Confirmer le mot de passe" type="password" placeholder=""
        value={form.confirm} onChange={set('confirm')} error={errors.confirm} />

      {/* Pièce justificative */}
      <FileInput
        label="Pièce justificative (carte étudiante, acte de naissance…)"
        accept=".pdf,.jpg,.jpeg,.png"
        error={errors.file}
        onChange={handleFileChange}
      />
      {file && (
        <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
          Fichier sélectionné : <strong>{file.name}</strong>
        </p>
      )}

      {authError && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{authError}</p>
      )}

      <Button type="submit" className="w-full" size="lg">
        <UserPlus size={18} /> Soumettre ma demande
      </Button>

      <button type="button" onClick={onBack} className="w-full text-sm text-gray-500 hover:text-emerald-700 flex items-center justify-center gap-1 py-1">
        <ArrowLeft size={14} /> Déjà membre ? Se connecter
      </button>
    </form>
  );
}
