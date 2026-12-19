import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Droplets,
  FileDown,
  Loader2,
  ScanLine,
  Sprout,
  Upload,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardShell } from '../components/DashboardShell';
import { apiFetch, getAuthToken } from '../lib/api';

export function CropRecommendationPage() {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState({
    soil_type: 'loamy',
    soil_ph: 6.7,
    season: 'Kharif',
    temperature_c: 29,
    water_availability: 'moderate',
    land_area_acres: 2.5,
  });
  const [results, setResults] = useState<any[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/ai/crop-recommendation', {
        method: 'POST',
        body: JSON.stringify({ ...form, lang: i18n.language }),
      });
      setResults(data.recommendations || []);
      setDisclaimer(data.disclaimer || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (results.length > 0) {
      fetchRecommendations();
    }
  }, [i18n.language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchRecommendations();
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const token = getAuthToken();
      const resp = await fetch('/api/ai/crop-recommendation/pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          recommendations: results,
          inputs: form,
          lang: i18n.language,
        }),
      });
      if (!resp.ok) throw new Error('PDF generation failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kisan-alert-crop-report-${i18n.language}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <DashboardShell title={t('cropRec.title')}>
      <div className="space-y-6">
        {/* Form Card at Top */}
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white ka-card p-6 space-y-5">
          <h2 className="font-bold text-lg text-[#1F2937] flex items-center gap-2">
            <Sprout className="h-5 w-5 text-[#176B45]" />
            <span>{t('cropRec.formTitle')}</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.season')}</label>
              <select
                value={form.season}
                onChange={(e) => setForm({ ...form, season: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Kharif">{t('options.seasons.Kharif')}</option>
                <option value="Rabi">{t('options.seasons.Rabi')}</option>
                <option value="Zaid">{t('options.seasons.Zaid')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.soilType')}</label>
              <select
                value={form.soil_type}
                onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="loamy">{t('options.soils.loamy')}</option>
                <option value="black">{t('options.soils.black')}</option>
                <option value="red">{t('options.soils.red')}</option>
                <option value="clay">{t('options.soils.clay')}</option>
                <option value="sandy">{t('options.soils.sandy')}</option>
                <option value="alluvial">{t('options.soils.alluvial')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.soilPh')}</label>
              <input
                type="number"
                step="0.1"
                value={form.soil_ph}
                onChange={(e) => setForm({ ...form, soil_ph: Number(e.target.value) })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.waterAvail')}</label>
              <select
                value={form.water_availability}
                onChange={(e) => setForm({ ...form, water_availability: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="abundant">{t('options.water.abundant')}</option>
                <option value="moderate">{t('options.water.moderate')}</option>
                <option value="limited">{t('options.water.limited')}</option>
                <option value="rainfed">{t('options.water.rainfed')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.temperature')}</label>
              <input
                type="number"
                value={form.temperature_c}
                onChange={(e) => setForm({ ...form, temperature_c: Number(e.target.value) })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropRec.landArea')}</label>
              <input
                type="number"
                step="0.5"
                value={form.land_area_acres}
                onChange={(e) => setForm({ ...form, land_area_acres: Number(e.target.value) })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] px-6 rounded-xl bg-[#176B45] hover:bg-[#135838] text-white text-sm font-semibold inline-flex items-center gap-2 ka-transition"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{t('cropRec.generateBtn')}</span>
          </button>
        </form>

        {/* Results in Separate Equal-Sized Cards Below Form */}
        {results.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center text-sm text-[#64748B]">
            {t('cropRec.emptyHint')}
          </div>
        ) : (
          <div className="space-y-5">
            {disclaimer && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                {disclaimer}
              </div>
            )}
            <h2 className="text-lg font-bold text-[#1F2937]">{t('cropRec.resultsTitle')}</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {results.map((rec) => (
                <div
                  key={rec.crop_name_en || rec.crop_name}
                  className="h-full rounded-3xl bg-white ka-card overflow-hidden flex flex-col"
                >
                  <div className="h-48 bg-slate-100 overflow-hidden shrink-0">
                    <img
                      src={rec.image_url}
                      alt={rec.crop_name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#1F2937]">{rec.crop_name}</h3>
                        <span className="px-3 py-1 rounded-full bg-[#E8F5E9] text-[#176B45] text-xs font-bold shrink-0">
                          {rec.suitability_score}%
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-[#64748B]">
                        <p><strong>{t('cropRec.soilSuitability')}:</strong> {rec.soil_suitability}</p>
                        <p><strong>{t('cropRec.weatherSuitability')}:</strong> {rec.weather_suitability}</p>
                        <p><strong>{t('cropRec.waterReq')}:</strong> {rec.water_requirement}</p>
                        <p><strong>{t('cropRec.duration')}:</strong> {rec.growth_duration}</p>
                        <p><strong>{t('cropRec.expectedYield')}:</strong> {rec.expected_yield}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-semibold text-[#176B45]">{t('cropRec.reason')}</p>
                      <p className="text-xs text-[#1F2937] mt-1">{rec.explanation}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="min-h-[46px] px-6 rounded-xl bg-[#176B45] hover:bg-[#135838] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm ka-transition"
              >
                {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                <span>{downloadingPdf ? t('common.downloadingPdf') : t('common.downloadPdf')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function CropHealthPage() {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<'disease' | 'pest' | 'report'>('disease');

  // Problem Report State
  const [repCrop, setRepCrop] = useState('');
  const [repCategory, setRepCategory] = useState('disease');
  const [repDesc, setRepDesc] = useState('');
  const [repFile, setRepFile] = useState<File | null>(null);
  const [repLoading, setRepLoading] = useState(false);
  const [repErr, setRepErr] = useState('');
  const [repSuccess, setRepSuccess] = useState(false);
  const [myReports, setMyReports] = useState<any[]>([]);

  const loadReports = () => {
    apiFetch('/farmer/problem-reports')
      .then((d) => setMyReports(d.reports || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (activeTab === 'report') loadReports();
  }, [activeTab]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepErr('');
    setRepSuccess(false);
    setRepLoading(true);
    try {
      const fd = new FormData();
      fd.append('crop_name', repCrop.trim());
      fd.append('category', repCategory);
      fd.append('description', repDesc.trim());
      if (repFile) fd.append('image', repFile);
      await apiFetch('/farmer/problem-reports', { method: 'POST', body: fd });
      setRepCrop('');
      setRepDesc('');
      setRepFile(null);
      setRepSuccess(true);
      loadReports();
    } catch (err: any) {
      setRepErr(err.message || t('common.errorGeneric'));
    } finally {
      setRepLoading(false);
    }
  };

  // Disease Detection State
  const [cropNameInput, setCropNameInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [diagnosis, setDiagnosis] = useState<any>(null);
  const [diseaseErr, setDiseaseErr] = useState('');
  const [diseaseLoading, setDiseaseLoading] = useState(false);

  // Pest Risk Advisory State
  const [pestCrop, setPestCrop] = useState('Paddy (Rice)');
  const [pestDays, setPestDays] = useState(45);
  const [pestResult, setPestResult] = useState<any>(null);
  const [pestLoading, setPestLoading] = useState(false);

  const applySelectedFile = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setDiseaseErr(t('cropHealth.imageRequiredError'));
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setDiseaseErr('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applySelectedFile(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    applySelectedFile(e.dataTransfer.files?.[0]);
  };

  const handleDiseaseAnalyse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropNameInput.trim()) {
      setDiseaseErr(t('cropHealth.cropRequiredError'));
      return;
    }
    if (!file) {
      setDiseaseErr(t('cropHealth.imageRequiredError'));
      return;
    }
    setDiseaseLoading(true);
    setDiseaseErr('');
    try {
      const fd = new FormData();
      fd.append('crop_name', cropNameInput.trim());
      fd.append('lang', i18n.language);
      fd.append('image', file);
      const data = await apiFetch('/ai/disease-detection', { method: 'POST', body: fd });
      setDiagnosis(data.diagnosis);
    } catch (err: any) {
      setDiseaseErr(err.message || t('common.errorGeneric'));
    } finally {
      setDiseaseLoading(false);
    }
  };

  const handlePestAssess = async (e: React.FormEvent) => {
    e.preventDefault();
    setPestLoading(true);
    try {
      const data = await apiFetch('/ai/pest-prediction', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: pestCrop,
          days_since_sowing: pestDays,
          lang: i18n.language,
        }),
      });
      setPestResult(data);
    } finally {
      setPestLoading(false);
    }
  };

  return (
    <DashboardShell title={t('cropHealth.title')}>
      <div className="space-y-6">
        {/* Two Clear Tabs inside Crop Health */}
        <div className="inline-flex rounded-2xl bg-white border border-slate-200 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('disease')}
            className={`min-h-[42px] px-5 rounded-xl text-sm font-semibold flex items-center gap-2 ka-transition ${
              activeTab === 'disease' ? 'bg-[#176B45] text-white' : 'text-[#64748B] hover:bg-slate-50'
            }`}
          >
            <ScanLine className="h-4 w-4" />
            <span>{t('cropHealth.tabDisease')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pest')}
            className={`min-h-[42px] px-5 rounded-xl text-sm font-semibold flex items-center gap-2 ka-transition ${
              activeTab === 'pest' ? 'bg-[#176B45] text-white' : 'text-[#64748B] hover:bg-slate-50'
            }`}
          >
            <Bug className="h-4 w-4" />
            <span>{t('cropHealth.tabPest')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`min-h-[42px] px-5 rounded-xl text-sm font-semibold flex items-center gap-2 ka-transition ${
              activeTab === 'report' ? 'bg-[#176B45] text-white' : 'text-[#64748B] hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>{t('cropHealth.tabReport')}</span>
          </button>
        </div>

        {/* A. DISEASE DETECTION */}
        {activeTab === 'disease' && (
          <div className="grid lg:grid-cols-2 gap-6 items-stretch">
            <form onSubmit={handleDiseaseAnalyse} className="h-full rounded-3xl bg-white ka-card p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <h2 className="font-bold text-lg text-[#1F2937]">{t('cropHealth.uploadTitle')}</h2>

                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                    {t('cropHealth.manualCropLabel')}
                  </label>
                  <input
                    type="text"
                    value={cropNameInput}
                    onChange={(e) => setCropNameInput(e.target.value)}
                    placeholder={t('cropHealth.manualCropPlaceholder')}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={handleDrop}
                  className={`block border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer ka-transition ${
                    isDragging
                      ? 'border-[#176B45] bg-[#E8F5E9]/75 scale-[1.01]'
                      : 'border-slate-300 hover:border-[#176B45] bg-[#F7F8F3]'
                  }`}
                >
                  <Upload className="h-8 w-8 mx-auto text-[#176B45] mb-2" />
                  <span className="text-sm font-semibold text-[#1F2937] block">
                    {file ? file.name : t('cropHealth.chooseImage')}
                  </span>
                  <span className="text-xs text-[#64748B] mt-1 block">{t('cropHealth.uploadHint')}</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>

                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Leaf preview"
                    className="w-full h-48 object-cover rounded-2xl border border-slate-200"
                  />
                )}

                {diseaseErr && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                    {diseaseErr}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={diseaseLoading}
                className="w-full min-h-[46px] rounded-xl bg-[#176B45] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {diseaseLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{diseaseLoading ? t('cropHealth.analysing') : t('cropHealth.analyseBtn')}</span>
              </button>
            </form>

            <div className="h-full rounded-3xl bg-white ka-card p-6 flex flex-col justify-between">
              {diagnosis ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {t('cropHealth.enteredCrop')}: <strong>{diagnosis.crop_name}</strong>
                      </p>
                      <h3 className="text-xl font-bold text-[#1F2937] mt-0.5">{diagnosis.disease_name}</h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        diagnosis.confident
                          ? 'bg-[#E8F5E9] text-[#176B45]'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {diagnosis.confident
                        ? `${t('cropHealth.confidence')}: ${diagnosis.confidence}%`
                        : t('cropHealth.uncertainBadge')}
                    </span>
                  </div>

                  {!diagnosis.confident && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 text-xs font-semibold text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{t('cropHealth.retakePrompt')}</span>
                    </div>
                  )}

                  <div className="space-y-3 text-sm">
                    {diagnosis.symptoms?.length > 0 && (
                      <div>
                        <p className="font-bold text-[#1F2937]">{t('cropHealth.symptoms')}</p>
                        <ul className="list-disc pl-5 text-[#64748B] text-xs space-y-1 mt-1">
                          {diagnosis.symptoms.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {diagnosis.causes?.length > 0 && (
                      <div>
                        <p className="font-bold text-[#1F2937]">{t('cropHealth.causes')}</p>
                        <ul className="list-disc pl-5 text-[#64748B] text-xs space-y-1 mt-1">
                          {diagnosis.causes.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {diagnosis.management?.length > 0 && (
                      <div>
                        <p className="font-bold text-[#1F2937]">{t('cropHealth.treatment')}</p>
                        <ul className="list-disc pl-5 text-[#64748B] text-xs space-y-1 mt-1">
                          {diagnosis.management.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {diagnosis.pesticide_recommendation && (
                      <div className="rounded-2xl bg-[#F7F8F3] border border-[#2E8B57]/30 p-4 space-y-2">
                        <p className="font-bold text-[#176B45]">{t('cropHealth.pesticideTitle')}</p>
                        <div className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-xl bg-[#E8F5E9] p-3">
                            <p className="font-bold text-[#176B45]">{t('cropHealth.organicOption')}</p>
                            <p className="text-[#1F2937] mt-1">{diagnosis.pesticide_recommendation.organic}</p>
                          </div>
                          <div className="rounded-xl bg-white border border-slate-200 p-3">
                            <p className="font-bold text-[#1F2937]">{t('cropHealth.chemicalOption')}</p>
                            <p className="text-[#64748B] mt-1">{diagnosis.pesticide_recommendation.chemical}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {diagnosis.prevention?.length > 0 && (
                      <div>
                        <p className="font-bold text-[#1F2937]">{t('cropHealth.prevention')}</p>
                        <ul className="list-disc pl-5 text-[#64748B] text-xs space-y-1 mt-1">
                          {diagnosis.prevention.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {diagnosis.when_to_contact_expert && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                        <strong>{t('cropHealth.expertWhen')}:</strong> {diagnosis.when_to_contact_expert}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-sm text-[#64748B] py-12">
                  <ScanLine className="h-10 w-10 text-[#176B45]/50 mb-3" />
                  <p>{t('cropHealth.uploadHint')}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* B. PEST RISK ADVISORY */}
        {activeTab === 'pest' && (
          <div className="space-y-6">
            <form onSubmit={handlePestAssess} className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#1F2937]">{t('cropHealth.pestInputTitle')}</h2>
              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    {t('cropHealth.manualCropLabel')}
                  </label>
                  <input
                    required
                    value={pestCrop}
                    onChange={(e) => setPestCrop(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    {t('dashboard.sowingDateLabel')} (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={pestDays}
                    onChange={(e) => setPestDays(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pestLoading}
                  className="min-h-[42px] px-6 rounded-xl bg-[#176B45] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {pestLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{pestLoading ? t('cropHealth.assessingPest') : t('cropHealth.assessPestBtn')}</span>
                </button>
              </div>
            </form>

            {pestResult && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                  {pestResult.disclaimer}
                </div>
                <div className="grid md:grid-cols-2 gap-6 items-stretch">
                  {pestResult.assessments?.map((a: any, idx: number) => (
                    <div key={idx} className="h-full rounded-3xl bg-white ka-card p-6 space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-[#64748B]">{a.crop_name}</p>
                            <h3 className="text-lg font-bold text-[#1F2937]">{a.pest_name}</h3>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                              a.risk_level === 'High'
                                ? 'bg-red-50 text-[#DC2626]'
                                : a.risk_level === 'Medium'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-[#E8F5E9] text-[#176B45]'
                            }`}
                          >
                            {t('cropHealth.riskLevel')}: {a.risk_label}
                          </span>
                        </div>

                        <p className="text-xs text-[#64748B]">
                          <strong>{t('cropHealth.weatherUsed')}:</strong> {a.weather_summary}
                        </p>
                        <p className="text-xs text-[#1F2937]">
                          <strong>{t('cropHealth.riskReason')}:</strong> {a.reason}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          <strong>{t('cropHealth.riskConditions')}:</strong> {a.risk_increasing_conditions}
                        </p>

                        <div>
                          <p className="text-xs font-bold text-[#1F2937]">{t('cropHealth.preventivePractices')}</p>
                          <ul className="list-disc pl-5 text-xs text-[#64748B] space-y-1 mt-1">
                            {a.preventive_practices?.map((p: string, i: number) => <li key={i}>{p}</li>)}
                          </ul>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-[#1F2937]">{t('cropHealth.recommendedActions')}</p>
                          <ul className="list-disc pl-5 text-xs text-[#64748B] space-y-1 mt-1">
                            {a.recommended_actions?.map((act: string, i: number) => <li key={i}>{act}</li>)}
                          </ul>
                        </div>

                        {a.limited_data_note && (
                          <div className="rounded-xl bg-slate-100 p-2.5 text-[11px] text-[#64748B] flex items-start gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{a.limited_data_note}</span>
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-[#64748B] pt-2 border-t border-slate-100">
                        {t('cropHealth.assessedAt')}: {new Date(a.assessed_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {/* C. REPORT A PROBLEM TO AGRICULTURE OFFICER */}
        {activeTab === 'report' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSubmitReport} className="lg:col-span-5 rounded-3xl bg-white ka-card p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#1F2937]">{t('cropHealth.reportTitle')}</h2>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropHealth.manualCropLabel')}</label>
                <input
                  required
                  value={repCrop}
                  onChange={(e) => setRepCrop(e.target.value)}
                  placeholder={t('cropHealth.manualCropPlaceholder')}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropHealth.reportCategory')}</label>
                <select
                  value={repCategory}
                  onChange={(e) => setRepCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="disease">{t('cropHealth.tabDisease')}</option>
                  <option value="pest">{t('cropHealth.tabPest')}</option>
                  <option value="irrigation">{t('notifications.categories.irrigation')}</option>
                  <option value="soil">{t('cropRec.soilType')}</option>
                  <option value="other">{t('common.all')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropHealth.reportDesc')}</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  placeholder={t('cropHealth.reportDescPlaceholder')}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('cropHealth.reportPhoto')}</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setRepFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[#64748B]"
                />
              </div>
              {repErr && <div className="p-3 rounded-xl bg-red-50 text-xs text-[#DC2626]">{repErr}</div>}
              {repSuccess && <div className="p-3 rounded-xl bg-[#E8F5E9] text-xs text-[#176B45] font-semibold">{t('cropHealth.reportSuccess')}</div>}
              <button
                type="submit"
                disabled={repLoading}
                className="w-full min-h-[44px] rounded-xl bg-[#176B45] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {repLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t('cropHealth.reportBtn')}</span>
              </button>
            </form>

            <div className="lg:col-span-7 rounded-3xl bg-white ka-card p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#1F2937]">{t('cropHealth.myReports')} ({myReports.length})</h2>
              {myReports.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t('common.noData')}</p>
              ) : (
                <div className="space-y-3">
                  {myReports.map((r) => (
                    <div key={r.id} className="rounded-2xl bg-[#F7F8F3] border border-slate-200 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#176B45]">{r.crop_name} · {r.category}</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase ${r.status === 'resolved' ? 'bg-[#E8F5E9] text-[#176B45]' : 'bg-amber-50 text-amber-800'}`}>
                          {r.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#1F2937]">{r.description}</p>
                      {r.officer_response && (
                        <div className="rounded-xl bg-[#E8F5E9] p-3 text-xs text-[#176B45]">
                          <strong>{r.officer_name}:</strong> {r.officer_response}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function IrrigationPage() {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState({
    crop_name: 'Paddy (Rice)',
    growth_stage: 'vegetative',
    soil_type: 'loamy',
    water_availability: 'moderate',
    sensor_moisture_pct: '',
  });
  const [advisory, setAdvisory] = useState<any>(null);
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/ai/irrigation', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          sensor_moisture_pct: form.sensor_moisture_pct ? Number(form.sensor_moisture_pct) : null,
          lang: i18n.language,
        }),
      });
      setAdvisory(data.advisory);
      setSource(data.weather_source);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (advisory) calculate();
  }, [i18n.language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await calculate();
  };

  return (
    <DashboardShell title={t('irrigation.title')}>
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white ka-card p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#1F2937] flex items-center gap-2">
            <Droplets className="h-5 w-5 text-[#176B45]" />
            <span>{t('irrigation.formTitle')}</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('irrigation.cropLabel')}</label>
              <input
                required
                value={form.crop_name}
                onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('irrigation.stageLabel')}</label>
              <select
                value={form.growth_stage}
                onChange={(e) => setForm({ ...form, growth_stage: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="initial">{t('dashboard.stages.initial')}</option>
                <option value="vegetative">{t('dashboard.stages.vegetative')}</option>
                <option value="flowering">{t('dashboard.stages.flowering')}</option>
                <option value="maturity">{t('dashboard.stages.maturity')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('irrigation.soilLabel')}</label>
              <select
                value={form.soil_type}
                onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="loamy">{t('options.soils.loamy')}</option>
                <option value="black">{t('options.soils.black')}</option>
                <option value="red">{t('options.soils.red')}</option>
                <option value="sandy">{t('options.soils.sandy')}</option>
                <option value="clay">{t('options.soils.clay')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('irrigation.waterAvailLabel')}</label>
              <select
                value={form.water_availability}
                onChange={(e) => setForm({ ...form, water_availability: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="abundant">{t('options.water.abundant')}</option>
                <option value="moderate">{t('options.water.moderate')}</option>
                <option value="limited">{t('options.water.limited')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('irrigation.sensorLabel')}</label>
              <input
                type="number"
                placeholder={t('irrigation.sensorPlaceholder')}
                value={form.sensor_moisture_pct}
                onChange={(e) => setForm({ ...form, sensor_moisture_pct: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 rounded-xl bg-[#176B45] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{t('irrigation.generateBtn')}</span>
          </button>
        </form>

        {advisory && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            <div className="h-full rounded-3xl bg-white ka-card p-6 space-y-2">
              <p className="text-xs font-semibold text-[#64748B]">{t('irrigation.waterQty')}</p>
              <p className="text-2xl font-extrabold text-[#176B45]">
                {advisory.water_needed_mm} {t('common.mm')}
              </p>
              <p className="text-xs text-[#64748B]">
                ≈ {advisory.water_needed_litres_per_ha?.toLocaleString()} {t('common.litresHa')}
              </p>
              <p className="text-xs text-[#1F2937] pt-2 border-t border-slate-100">
                <strong>{t('irrigation.cropLabel')}:</strong> {advisory.crop_name} ({t(`dashboard.stages.${advisory.growth_stage}`, { defaultValue: String(advisory.growth_stage) })})
              </p>
            </div>

            <div className="h-full rounded-3xl bg-white ka-card p-6 space-y-2">
              <p className="text-xs font-semibold text-[#64748B]">{t('irrigation.frequency')}</p>
              <p className="text-xl font-bold text-[#1F2937]">{advisory.frequency_label}</p>
              <p className="text-xs text-[#64748B]">
                {t('irrigation.daysBetween')}: <strong>{advisory.days_between_sessions} {t('irrigation.daysUnit')}</strong>
              </p>
              <p className="text-xs text-[#176B45] pt-2 border-t border-slate-100">
                <strong>{t('irrigation.nextDate')}:</strong> {advisory.next_irrigation_date}
              </p>
            </div>

            <div className="h-full rounded-3xl bg-white ka-card p-6 space-y-2">
              <p className="text-xs font-semibold text-[#64748B]">{t('irrigation.bestTiming')}</p>
              <div className="rounded-xl bg-[#E8F5E9] p-3 text-xs font-medium text-[#176B45] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{advisory.timing_advice}</span>
              </div>
              <p className="text-xs text-[#64748B] pt-1">
                <strong>{t('irrigation.soilInfo')}:</strong> {advisory.soil_info}
              </p>
            </div>

            <div className="md:col-span-2 lg:col-span-3 rounded-3xl bg-white border border-slate-200 p-6 grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-bold text-[#1F2937] mb-1">{t('irrigation.rainAdjust')}</p>
                <p className="text-sm text-[#64748B]">{advisory.rainfall_adjustment}</p>
                <p className="text-[11px] text-[#64748B] mt-2">{t('common.source')}: {source}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#1F2937] mb-1">{t('irrigation.waterSaving')}</p>
                <ul className="list-disc pl-5 text-sm text-[#64748B] space-y-1">
                  {advisory.water_saving_tips?.map((tip: string, i: number) => <li key={i}>{tip}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
