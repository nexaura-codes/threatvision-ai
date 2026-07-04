import React, { useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { FileUpload } from '../components/shared/FileUpload';
import { Badge } from '../components/shared/Badge';
import { ScoreBar } from '../components/shared/ScoreBar';
import { threatsAPI, verifyAPI, mlAPI } from '../services/api';
import { 
  Globe, Shield, Key, Mail, Cpu, FileWarning, 
  Smartphone, QrCode, ClipboardList, RefreshCw, 
  CheckCircle, ShieldAlert, Check, Play 
} from 'lucide-react';

export const ReportThreat: React.FC = () => {
  const [step, setStep] = useState(1);
  const [indicatorType, setIndicatorType] = useState<'url' | 'domain' | 'ip' | 'file_hash' | 'email' | 'apk' | 'qr'>('url');
  const [indicatorValue, setIndicatorValue] = useState('');
  const [category, setCategory] = useState('Phishing');
  const [description, setDescription] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [scanStatus, setScanStatus] = useState<string>('');
  const [scanProgress, setScanProgress] = useState(0);
  
  const [reportResult, setReportResult] = useState<any>(null);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [aiPrediction, setAiPrediction] = useState<any>(null);

  const indicatorTypes = [
    { type: 'url', label: 'URL / Link', icon: Globe, placeholder: 'https://suspicious-paypal-login.xyz/verify' },
    { type: 'domain', label: 'Domain Name', icon: Globe, placeholder: 'evil-phishing-domain.xyz' },
    { type: 'ip', label: 'IP Address', icon: Key, placeholder: '192.168.1.1' },
    { type: 'file_hash', label: 'File Hash (MD5/SHA)', icon: FileWarning, placeholder: '4a2b1c3d...' },
    { type: 'email', label: 'Email Address', icon: Mail, placeholder: 'billing-fraud@service-support.net' },
    { type: 'apk', label: 'Android APK File', icon: Smartphone, placeholder: 'rogue-banking-app.apk' },
    { type: 'qr', label: 'QR Code Data', icon: QrCode, placeholder: 'Paste decoded QR string or link' },
  ];

  const categories = [
    "Phishing", "Malware", "Scam", "Ransomware", 
    "Fake Banking", "Fake UPI", "Botnet", "Spam", "Unknown"
  ];

  const handleNext = () => {
    if (step === 2 && !indicatorValue) {
      alert("Please enter a valid indicator value.");
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
  };

  const executeSubmit = async () => {
    setLoading(true);
    setScanProgress(10);
    setScanStatus('Registering threat indicator record in CyberSentinel DB...');

    try {
      // 1. Submit report
      const submitRes = await threatsAPI.reportThreat({
        indicator_value: indicatorValue,
        indicator_type: indicatorType,
        description: description || `Indicator scan submitted via reporting terminal: ${indicatorValue}`,
        category: category,
        severity: 'info'
      });
      
      const reportId = submitRes.report_id;
      
      // 2. Animate scans (looks amazing for hackathon visual appeal)
      const scanSteps = [
        { progress: 30, status: 'Scanning VirusTotal threat database engines...' },
        { progress: 50, status: 'Checking URLHaus online malware repository listings...' },
        { progress: 70, status: 'Running AlienVault OTX IP & domain pulse searches...' },
        { progress: 85, status: 'Executing local ensemble RandomForest AI feature evaluation...' },
        { progress: 95, status: 'Aggregating weights and computing final threat index...' },
      ];

      for (const s of scanSteps) {
        await new Promise(resolve => setTimeout(resolve, 800));
        setScanProgress(s.progress);
        setScanStatus(s.status);
      }

      // 3. Fetch results
      const [detail, verifyData] = await Promise.all([
        threatsAPI.getThreatDetail(reportId),
        verifyAPI.getStatus(reportId)
      ]);

      setReportResult(detail);
      setVerifications(verifyData);
      
      if (detail.ai_predictions && detail.ai_predictions.length > 0) {
        setAiPrediction(detail.ai_predictions[0]);
      }

      setScanProgress(100);
      setScanStatus('Complete. Threat Analysis report generated.');
      await new Promise(resolve => setTimeout(resolve, 500));
      setStep(5); // Show results screen
      setLoading(false);
    } catch (err) {
      console.error(err);
      alert("Verification sequence failed. Re-initiating terminal.");
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setIndicatorValue('');
    setDescription('');
    setEvidenceFile(null);
    setReportResult(null);
    setVerifications([]);
    setAiPrediction(null);
  };

  return (
    <PageWrapper>
      {/* Page Header */}
      <div className="flex items-center justify-between text-left">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ClipboardList className="text-purple-400" />
            <span>Threat Submission Terminal</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Submit threat vectors to run asynchronous API queries and AI evaluations</p>
        </div>
      </div>

      {/* Main wizard card container */}
      <div className="glass border border-slate-800/60 rounded-3xl max-w-3xl mx-auto p-8 shadow-xl relative min-h-[400px] flex flex-col justify-between">
        
        {/* Progress header */}
        {step < 5 && !loading && (
          <div className="flex items-center justify-between border-b border-slate-900/60 pb-5 mb-6 text-xs text-slate-500 font-semibold uppercase tracking-wider">
            <span className={step === 1 ? 'text-purple-400 font-bold' : ''}>1. Select Indicator</span>
            <span className="text-slate-700">/</span>
            <span className={step === 2 ? 'text-purple-400 font-bold' : ''}>2. Enter Details</span>
            <span className="text-slate-700">/</span>
            <span className={step === 3 ? 'text-purple-400 font-bold' : ''}>3. Category</span>
            <span className="text-slate-700">/</span>
            <span className={step === 4 ? 'text-purple-400 font-bold' : ''}>4. Upload Evidence</span>
          </div>
        )}

        {/* Wizard Steps */}
        {!loading && (
          <div className="flex-1 text-left">
            {/* STEP 1: SELECT TYPE */}
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-100">Step 1: Choose indicator type</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {indicatorTypes.map((item) => {
                    const SelectedIcon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => {
                          setIndicatorType(item.type as any);
                          setStep(2);
                        }}
                        className={`flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all duration-300 group cursor-pointer
                          ${indicatorType === item.type 
                            ? 'border-purple-500 bg-purple-500/5 text-purple-300 shadow-md shadow-purple-500/5' 
                            : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 text-slate-400 hover:text-slate-200'}
                        `}
                      >
                        <div className={`p-2.5 rounded-xl border transition-colors
                          ${indicatorType === item.type 
                            ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
                            : 'bg-slate-900 border-slate-800 text-slate-500 group-hover:text-purple-400'}
                        `}>
                          <SelectedIcon size={20} />
                        </div>
                        <span className="text-xs font-bold">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: INPUT VALUE */}
            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-100">Step 2: Enter indicator value</h3>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Indicator Value</label>
                  <input
                    type="text"
                    required
                    value={indicatorValue}
                    onChange={(e) => setIndicatorValue(e.target.value)}
                    placeholder={indicatorTypes.find(t => t.type === indicatorType)?.placeholder}
                    className="w-full px-4 py-3 rounded-xl border border-slate-800 bg-slate-900 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 font-mono text-sm text-slate-200"
                  />
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Ensure exact values: full URL protocol (http/https), complete IP addresses, or correct hex format hashes.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: CATEGORY */}
            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-100">Step 3: Select threat category classification</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setStep(4);
                      }}
                      className={`py-3.5 px-4 rounded-xl border text-center font-semibold text-xs transition-all duration-200 cursor-pointer
                        ${category === cat 
                          ? 'border-purple-500 bg-purple-500/5 text-purple-300' 
                          : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900 text-slate-400 hover:text-slate-200'}
                      `}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: EVIDENCE AND SUBMISSION */}
            {step === 4 && (
              <div className="space-y-5">
                <h3 className="text-base font-bold text-slate-100">Step 4: Attach description & evidence</h3>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Threat Notes / Description</label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Detail how the threat was discovered, targets, behavior, phishing patterns, or signs of compromise..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-800 bg-slate-900 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-xs text-slate-200 leading-normal"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Evidence Uploads</label>
                    <FileUpload 
                      accept="image/*,application/pdf"
                      onFileSelect={(file) => setEvidenceFile(file)}
                      label="Upload threat logs, headers file, or screenshot evidence"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: RESULTS VIEW */}
            {step === 5 && reportResult && (
              <div className="space-y-6">
                {/* Result header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900/60 pb-5">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-100">Analysis complete</h3>
                    <code className="font-mono text-xs text-purple-300 block select-all truncate max-w-md mt-1 bg-slate-900/60 px-2 py-1 rounded">
                      {reportResult.indicator_value}
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge label={reportResult.severity} variant="severity" value={reportResult.severity} />
                    <Badge label={reportResult.status.replace('_', ' ')} variant="status" value={reportResult.status} />
                  </div>
                </div>

                {/* Score section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Gauge */}
                  <div className="glass border border-slate-800/80 p-5 rounded-2xl flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Threat Index</span>
                    <h4 className={`text-5xl font-extrabold mt-3 font-mono
                      ${reportResult.confidence_score >= 75 ? 'text-red-500' : reportResult.confidence_score >= 40 ? 'text-yellow-500' : 'text-green-500'}
                    `}>
                      {reportResult.confidence_score.toFixed(0)}%
                    </h4>
                    <p className="text-[10px] text-slate-400 mt-3 italic">Final weighted scoring aggregate</p>
                  </div>

                  {/* AI classifier results */}
                  <div className="glass border border-slate-800/80 p-5 rounded-2xl md:col-span-2 text-left space-y-3">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Local AI Inference</span>
                    {aiPrediction ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300">Model used:</span>
                          <span className="text-xs font-mono font-medium text-slate-400">{aiPrediction.model_name}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300">AI prediction label:</span>
                          <span className="text-xs font-bold text-purple-400 capitalize">{aiPrediction.prediction_label}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300">AI confidence:</span>
                          <span className="text-xs font-bold text-purple-400 font-mono">{(aiPrediction.confidence * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No prediction log found</p>
                    )}
                  </div>
                </div>

                {/* API verification Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">External Check results</h4>
                  <div className="overflow-hidden border border-slate-850 rounded-2xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-semibold">
                          <th className="p-3.5">API Endpoint</th>
                          <th className="p-3.5">Verdict status</th>
                          <th className="p-3.5 text-right">API Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-slate-300 bg-slate-900/20">
                        {verifications.length > 0 ? (
                          verifications.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-800/10">
                              <td className="p-3.5 capitalize font-medium">{v.api_name.replace('_', ' ')}</td>
                              <td className="p-3.5">
                                <span className={`font-semibold
                                  ${v.score >= 70 ? 'text-red-400' : v.score >= 30 ? 'text-yellow-400' : 'text-green-400'}
                                `}>
                                  {v.score >= 70 ? 'Malicious' : v.score >= 30 ? 'Suspicious' : 'Clean'}
                                </span>
                              </td>
                              <td className="p-3.5 text-right font-mono font-bold">{v.score.toFixed(0)}/100</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="p-6 text-center text-slate-500">
                              No external engine checks reported
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recommendations */}
                <div className={`p-4 rounded-2xl border flex items-start gap-3 text-left
                  ${reportResult.confidence_score >= 75 
                    ? 'bg-red-500/5 border-red-500/20 text-red-400' 
                    : reportResult.confidence_score >= 40 
                      ? 'bg-yellow-500/5 border-yellow-500/20 text-yellow-400' 
                      : 'bg-green-500/5 border-green-500/20 text-green-400'}
                `}>
                  <div className="shrink-0 mt-0.5">
                    {reportResult.confidence_score >= 75 ? <ShieldAlert size={18} /> : <CheckCircle size={18} />}
                  </div>
                  <div>
                    <h5 className="font-bold text-sm">Operator System recommendation</h5>
                    <p className="text-xs opacity-90 mt-1 leading-relaxed">
                      {reportResult.confidence_score >= 75 
                        ? 'CRITICAL THREAT DETECTED. Block access on gateway proxy firewalls, revoke DNS queries, notify network users, and export evidence logs immediately.' 
                        : reportResult.confidence_score >= 40 
                          ? 'SUSPICIOUS INDICATOR. Monitor connections closely, check traffic destinations, review host behavior anomalies, and request manual peer validation.' 
                          : 'SAFE INDICATOR. No threat matched across scanning nodes and classifier pipelines. Keep standard logging active.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* LOADING ANIMATED MONITOR */}
        {loading && (
          <div className="flex-1 flex flex-col items-center justify-center py-10 space-y-6 text-left max-w-md mx-auto">
            <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-inner">
              <div className="flex justify-between items-center text-xs text-slate-400 font-semibold mb-3">
                <span>Verification scan in progress</span>
                <span className="font-mono">{scanProgress}%</span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                <div 
                  className="h-full bg-purple-500 shadow shadow-purple-500/20 rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            </div>
            
            <div className="flex items-start gap-3 text-slate-300">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-purple-500 border-t-transparent shrink-0 mt-0.5"></div>
              <span className="text-xs font-semibold leading-relaxed text-slate-400">{scanStatus}</span>
            </div>
          </div>
        )}

        {/* Wizard Footer buttons */}
        {!loading && (
          <div className="flex items-center justify-between border-t border-slate-900/60 pt-5 mt-6">
            {step > 1 && step < 5 ? (
              <button
                type="button"
                onClick={handleBack}
                className="px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
              >
                Back
              </button>
            ) : (
              <div />
            )}
            
            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow shadow-purple-500/10 transition-colors cursor-pointer"
              >
                Next Step
              </button>
            ) : step === 4 ? (
              <button
                type="button"
                onClick={executeSubmit}
                className="px-6 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-500 text-white shadow shadow-purple-500/10 hover:opacity-95 transition-opacity cursor-pointer flex items-center gap-2"
              >
                <Play size={14} className="fill-white" />
                <span>Initialize verification</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow shadow-purple-500/10 transition-colors cursor-pointer"
              >
                Scan Another Vector
              </button>
            )}
          </div>
        )}
      </div>
    </PageWrapper>
  );
};
