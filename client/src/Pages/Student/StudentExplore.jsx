import React, { useState } from 'react';
import { 
  BookOpen, 
  CheckCircle2, 
  ChevronDown, 
  HelpCircle, 
  Layers,
  ArrowRight
} from 'lucide-react';

const StudentExplore = () => {
  const [openFaq, setOpenFaq] = useState(-1);

  // Data structure: Each object is a completely independent process
  const processes = [
    {
      id: "proc-1",
      title: "On-Duty Application Procedure",
      description: "Procedure to apply for On-duty depending on type of internship.",
      icon: <Layers className="w-6 h-6 text-indigo-600" />,
      accentColor: "blue",
      steps: [
        {
          stepTitle: "Mandatory intern (counted for course credits)",
          subSteps: [
            "OD upto 15 days is provided by default, whether company-based or research-based off-campus",
            "For inhouse research internship, OD request is granted upto 10 days.",
            "For students who obtained internships via CDC, OD given according to time spent in company.",
          ]
        },
        {
          stepTitle: "Own interest internship",
          subSteps: [
            "Students are eligible for 10 days of OD"
          ]
        },
      ]
    },
    {
      id: "proc-2",
      title: "Bonafide Requests",
      description: "Procedure to apply for bonafide certficate",
      icon: <Layers className="w-6 h-6 text-indigo-600" />,
      accentColor: "indigo",
      steps: [
        {
          stepTitle: "General Procedure",
          subSteps: [
            "Hardcopy dept-signed bonafide requests are asked to approach the department office.",
            "Students should fill the bonafide form as instructed in the software, giving details of the requestor of bonafide. Students are advised that the e-bonafide will be emailed to the requestors directly after verifying their contact."
          ]
        }
      ]
    }
  ];

  const faqs = [
    { q: "How long does the bonafide generation process take?", a: "Typically, bonafide certificate is provided within 3-5 days after all sub-steps are checked." },
    { q: "What specific documents might be necessary when registering an internship?", a: " Each intern has a doc submission option for submitting Offer letter, Completion letter, Internship Report" },
    { q: "Can I make changes to documents after submitting?", a: "Yes, if approval hasn't been given by internship in-charge." }
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] py-20 px-4 font-sans">
      <div className="max-w-4xl mx-auto">

        {/* Independent Processes Stack */}
        <div className="space-y-20 mb-32">
          {processes.map((proc) => (
            <section key={proc.id} className="relative">
              {/* Process Card */}
              <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-sm overflow-hidden transition-all hover:shadow-md">
                
                {/* Header Section */}
                <div className={`p-8 md:p-12 border-b border-slate-50 bg-${proc.accentColor}-50/30`}>
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center shrink-0">
                      {proc.icon}
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900">{proc.title}</h2>
                      <p className="text-slate-500 mt-2 leading-relaxed max-w-2xl">
                        {proc.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Steps & Sub-steps Section */}
                <div className="p-8 md:p-12 space-y-16">
                  {proc.steps.map((step, sIdx) => (
                    <div key={sIdx} className="group">
                      
                      {/* Step Title (Independant Level) */}
                      <div className="flex items-center gap-3 mb-8">
                        <ArrowRight size={20} className={`text-${proc.accentColor}-500`} />
                        <h3 className="text-xl font-extrabold text-slate-800 uppercase tracking-wide">
                          {step.stepTitle}
                        </h3>
                      </div>

                      {/* Sub-steps Vertical Stack */}
                      <div className="grid grid-cols-1 gap-4 ml-2">
                        {step.subSteps.map((sub, subIdx) => (
                          <div 
                            key={subIdx} 
                            className="flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-transparent hover:border-slate-200 hover:bg-white transition-all group/sub"
                          >
                            <div className="mt-1">
                              <CheckCircle2 size={18} className={`text-${proc.accentColor}-400 group-hover/sub:text-${proc.accentColor}-600 transition-colors`} />
                            </div>
                            <p className="text-slate-700 font-medium leading-relaxed">
                              {sub}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* FAQ Section */}
        <section className="max-w-3xl mx-auto">
          <div className="flex items-center justify-center gap-3 mb-10">
            <HelpCircle className="w-6 h-6 text-slate-400" />
            <h2 className="text-2xl font-bold text-slate-900">Common Questions</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div 
                key={index} 
                className={`rounded-2xl border transition-all duration-300 ${
                  openFaq === index ? 'border-slate-900 bg-white shadow-sm' : 'border-slate-200 bg-white/50'
                }`}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                  className="w-full flex justify-between items-center p-6 text-left"
                >
                  <span className={`font-bold ${openFaq === index ? 'text-slate-900' : 'text-slate-600'}`}>
                    {faq.q}
                  </span>
                  <ChevronDown className={`shrink-0 transition-transform duration-300 ${openFaq === index ? 'rotate-180 text-slate-900' : 'text-slate-400'}`} />
                </button>
                
                <div className={`overflow-hidden transition-all duration-300 ${openFaq === index ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="px-6 pb-6 text-slate-500 leading-relaxed border-t border-slate-50 pt-4">
                    {faq.a}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};

export default StudentExplore;