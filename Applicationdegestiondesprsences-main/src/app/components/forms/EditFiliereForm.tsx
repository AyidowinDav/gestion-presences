import { useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface Option {
  id: number;
  nom: string;
  code: string;
}

interface EditFiliereFormProps {
  filiereId: number;
  initialFiliere: { nom: string; code: string };
  initialOption?: { id: number; nom: string; code: string } | null;
  existingOptions: Option[];
  submitError?: string;
  onSubmit: (data: {
    nom: string;
    code: string;
    option_id?: number | null;
    newOption?: { nom: string; code: string };
  }) => void;
  onCancel: () => void;
}

export default function EditFiliereForm({
  initialFiliere,
  initialOption,
  existingOptions,
  submitError,
  onSubmit,
  onCancel,
}: EditFiliereFormProps) {
  const [nom, setNom] = useState(initialFiliere.nom);
  const [code, setCode] = useState(initialFiliere.code);

  const defaultMode = initialOption ? 'existing' : 'none';
  const [optionMode, setOptionMode] = useState<'none' | 'existing' | 'new'>(defaultMode);
  const [selectedOptionId, setSelectedOptionId] = useState<number | ''>(initialOption?.id ?? '');
  const [newOptionNom, setNewOptionNom] = useState('');
  const [newOptionCode, setNewOptionCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!nom.trim()) errs.nom = 'Le nom est obligatoire';
    if (!code.trim()) errs.code = 'Le code est obligatoire';
    if (optionMode === 'existing' && !selectedOptionId) errs.option = 'Veuillez sélectionner une option';
    if (optionMode === 'new') {
      if (!newOptionNom.trim()) errs.newOptionNom = "Le nom de l'option est requis";
      if (!newOptionCode.trim()) errs.newOptionCode = "Le code de l'option est requis";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({
        nom: nom.trim(),
        code: code.trim().toUpperCase(),
        ...(optionMode === 'none' ? { option_id: null } : {}),
        ...(optionMode === 'existing' && selectedOptionId ? { option_id: Number(selectedOptionId) } : {}),
        ...(optionMode === 'new' ? { newOption: { nom: newOptionNom.trim(), code: newOptionCode.trim().toUpperCase() } } : {}),
      });
    } catch {
      // L'erreur est affichée via submitError
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Filière */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nom <span className="text-slate-500">*</span>
          </label>
          <input
            type="text"
            value={nom}
            onChange={(e) => { setNom(e.target.value); if (errors.nom) setErrors(p => ({ ...p, nom: '' })); }}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            placeholder="Ex: Systèmes Informatiques"
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-slate-700 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />{errors.nom}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Code <span className="text-slate-500">*</span>
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); if (errors.code) setErrors(p => ({ ...p, code: '' })); }}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors.code ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            placeholder="Ex: SI"
            maxLength={15}
          />
          {errors.code && (
            <p className="mt-1 text-sm text-slate-700 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />{errors.code}
            </p>
          )}
        </div>
      </div>

      {/* Option */}
      <div className="bg-gray-50 p-5 rounded-lg border border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">
          Option <span className="text-gray-500 font-normal">(optionnel)</span>
        </h3>
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            type="button"
            onClick={() => setOptionMode('none')}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${optionMode === 'none' ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
          >
            Sans option
          </button>
          <button
            type="button"
            onClick={() => { setOptionMode('existing'); if (!selectedOptionId && initialOption) setSelectedOptionId(initialOption.id); }}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${optionMode === 'existing' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
          >
            Option existante
          </button>
          <button
            type="button"
            onClick={() => { setOptionMode('new'); setNewOptionNom(''); setNewOptionCode(''); }}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${optionMode === 'new' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
          >
            Nouvelle option
          </button>
        </div>

        {optionMode === 'existing' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sélectionner une option <span className="text-slate-500">*</span>
            </label>
            {existingOptions.length === 0 ? (
              <p className="text-sm text-gray-500 italic">Aucune option disponible. Utilisez "Nouvelle option".</p>
            ) : (
              <select
                value={selectedOptionId}
                onChange={(e) => {
                  setSelectedOptionId(e.target.value === '' ? '' : Number(e.target.value));
                  if (errors.option) setErrors(p => ({ ...p, option: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.option ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              >
                <option value="">-- Choisir une option --</option>
                {existingOptions.map(o => (
                  <option key={o.id} value={o.id}>{o.nom} ({o.code})</option>
                ))}
              </select>
            )}
            {errors.option && (
              <p className="mt-1 text-sm text-slate-700 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.option}
              </p>
            )}
          </div>
        )}

        {optionMode === 'new' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de l'option <span className="text-slate-500">*</span>
              </label>
              <input
                type="text"
                value={newOptionNom}
                onChange={(e) => { setNewOptionNom(e.target.value); if (errors.newOptionNom) setErrors(p => ({ ...p, newOptionNom: '' })); }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.newOptionNom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                placeholder="Ex: Informatique"
              />
              {errors.newOptionNom && (
                <p className="mt-1 text-sm text-slate-700 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />{errors.newOptionNom}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Code de l'option <span className="text-slate-500">*</span>
              </label>
              <input
                type="text"
                value={newOptionCode}
                onChange={(e) => { setNewOptionCode(e.target.value.toUpperCase()); if (errors.newOptionCode) setErrors(p => ({ ...p, newOptionCode: '' })); }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors.newOptionCode ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                placeholder="Ex: INFO"
                maxLength={15}
              />
              {errors.newOptionCode && (
                <p className="mt-1 text-sm text-slate-700 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />{errors.newOptionCode}
                </p>
              )}
            </div>
          </div>
        )}

        {optionMode === 'none' && (
          <p className="text-sm text-gray-500 italic">La filière n'aura pas d'option associée.</p>
        )}
      </div>

      {submitError && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-slate-700 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {submitError}
        </div>
      )}

      <div className="flex justify-end space-x-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>
      </div>
    </form>
  );
}



