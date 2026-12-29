import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DetailRow, SafetyDisclaimerBanner } from '../components/SharedUI';
import { APP_VERSION } from './SettingsPage';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings } = useApp();

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-[#0F4C81] hover:bg-[#E3EFFB]"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-extrabold text-[#0A3358] sm:text-2xl">
          {strings.aboutTitle}
        </h1>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-[#0A3358] to-[#0F4C81] p-7 text-center text-white shadow-md">
        <div className="mx-auto flex h-15 w-15 items-center justify-center rounded-2xl bg-[#0D9488] shadow-inner">
          <Shield className="h-9 w-9 text-white" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold sm:text-2xl">
          BatchCheck – Offline Medicine Batch Alert Checker
        </h2>
        <p className="mt-1.5 text-sm font-semibold text-white/80">
          Web PWA Version {APP_VERSION}
        </p>
      </div>

      <div className="rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <DetailRow
          label="Application"
          value="BatchCheck – Offline Medicine Batch Alert Checker"
        />
        <DetailRow label="Project" value="Last-Mile Recall" />
        <DetailRow label="Team" value="Prime Innovators" />
        <DetailRow label="College" value="Smt. Kashibai Navale College of Engineering, Pune" />
        <DetailRow label="Event" value="INCURSION 2027" />
        <DetailRow label="Track" value="HEALTH – FH-2" />
      </div>

      <SafetyDisclaimerBanner
        headline="Decision Support, Not a Safety Guarantee"
        body="This application is a decision-support tool that checks scanned medicine batch details against alert records stored on the device. It does not guarantee medicine safety, replace regulatory laboratory testing, or replace professional judgement."
      />
    </div>
  );
};
