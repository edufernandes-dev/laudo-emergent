import { Check } from 'lucide-react';

export default function StepIndicator({ steps, currentStep }) {
  return (
    <div className='step-indicator'>
      {steps.map((step) => (
        <div key={step.id} className='step-item'>
          <div className={`step-circle ${currentStep === step.id ? 'active' : ''} ${currentStep > step.id ? 'completed' : ''}`}>
            {currentStep > step.id ? <Check size={20} /> : step.id}
          </div>
          <div className={`step-label ${currentStep === step.id ? 'active' : ''}`}>
            {step.label}
          </div>
        </div>
      ))}
    </div>
  );
}
