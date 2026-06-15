import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';
import { Download, FileText, Image as ImageIcon, FileSpreadsheet, TrendingUp, Sparkles, AlertCircle } from 'lucide-react';
import { ChatSession } from '../types';

interface AnalysisViewProps {
  chat: ChatSession;
}

const getEmotionColor = (name: string): string => {
  const norm = name.toLowerCase();
  if (norm.includes('stress') || norm.includes('angr') || norm.includes('annoy')) return '#EF4444'; // Red
  if (norm.includes('anxious') || norm.includes('worry') || norm.includes('fear') || norm.includes('nervous')) return '#EC4899'; // Pink
  if (norm.includes('sad') || norm.includes('lonely') || norm.includes('depress') || norm.includes('hurt')) return '#3B82F6'; // Blue
  if (norm.includes('calm') || norm.includes('relaxed') || norm.includes('peace') || norm.includes('comfort')) return '#10B981'; // Green
  if (norm.includes('happy') || norm.includes('joy') || norm.includes('excited') || norm.includes('good') || norm.includes('super')) return '#F59E0B'; // Amber
  if (norm.includes('confus') || norm.includes('doubt') || norm.includes('unknown')) return '#8B5CF6'; // Purple
  return '#6B7280'; // Gray fallback
};

const getIntentBadgeStyle = (intent: string): string => {
  const norm = intent.toLowerCase();
  if (norm.includes('greeting') || norm.includes('hello')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (norm.includes('vent') || norm.includes('complain')) return 'bg-amber-50 text-amber-700 border-amber-250';
  if (norm.includes('support') || norm.includes('comfort') || norm.includes('help')) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (norm.includes('advice') || norm.includes('question') || norm.includes('seek')) return 'bg-blue-50 text-blue-700 border-blue-200';
  return 'bg-stone-50 text-stone-600 border-stone-200';
};

export default function AnalysisView({ chat }: AnalysisViewProps) {
  // Extract all messages that have analysis attached to them
  const analyzedMessages = chat.messages.filter(m => m.role === 'user' && m.analysis);

  const uniqueEmotions = useMemo(() => {
    const emotionSet = new Set<string>();
    analyzedMessages.forEach(msg => {
      msg.analysis?.emotions?.forEach(emo => {
        if (emo.name) {
          const normalized = emo.name.charAt(0).toUpperCase() + emo.name.slice(1).toLowerCase();
          emotionSet.add(normalized);
        }
      });
    });
    return Array.from(emotionSet);
  }, [analyzedMessages]);

  // Prepare data for Recharts
  const chartData = useMemo(() => {
    return analyzedMessages.map((msg, index) => {
      const dataPoint: any = {
        name: `Msg ${index + 1}`,
        intent: msg.analysis?.intent || 'Unknown',
        messagePreview: msg.content.substring(0, 30) + (msg.content.length > 30 ? '...' : '')
      };

      // Initialize all unique emotions to 0 so lines connect smoothly
      uniqueEmotions.forEach(e => {
        dataPoint[e] = 0;
      });

      // Populate actual values
      msg.analysis?.emotions?.forEach(emotion => {
        if (emotion.name) {
          const normalized = emotion.name.charAt(0).toUpperCase() + emotion.name.slice(1).toLowerCase();
          dataPoint[normalized] = emotion.percentage || 0;
        }
      });

      return dataPoint;
    });
  }, [analyzedMessages, uniqueEmotions]);

  // Calculate Average Emotion Mix
  const averageEmotions = useMemo(() => {
    if (analyzedMessages.length === 0) return [];
    const totals: { [key: string]: number } = {};
    analyzedMessages.forEach(msg => {
      msg.analysis?.emotions?.forEach(emo => {
        if (emo.name) {
          const normalized = emo.name.charAt(0).toUpperCase() + emo.name.slice(1).toLowerCase();
          totals[normalized] = (totals[normalized] || 0) + (emo.percentage || 0);
        }
      });
    });

    const count = analyzedMessages.length;
    return Object.keys(totals).map(name => ({
      name,
      value: Math.round(totals[name] / count),
      color: getEmotionColor(name)
    })).sort((a, b) => b.value - a.value);
  }, [analyzedMessages]);

  // Find dominant overall emotion
  const dominantEmotion = useMemo(() => {
    if (averageEmotions.length === 0) return null;
    return averageEmotions[0];
  }, [averageEmotions]);

  // Download Chart as PNG
  const downloadChartPNG = () => {
    const svgElement = document.querySelector('.recharts-wrapper svg');
    if (!svgElement) return;
    try {
      const svgString = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = (window.URL || (window as any).webkitURL).createObjectURL(svgBlob);
      
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = svgElement.clientWidth * 2;
        canvas.height = svgElement.clientHeight * 2;
        const context = canvas.getContext('2d');
        if (context) {
          context.fillStyle = '#FFFFFF';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.scale(2, 2);
          context.drawImage(image, 0, 0);
          
          const png = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.href = png;
          downloadLink.download = 'thozhaa_emotions_chart.png';
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
        }
      };
      image.src = blobURL;
    } catch (err) {
      console.error("Failed to download PNG chart", err);
    }
  };

  // Download Report PDF (Trigger window.print with specialized CSS print layout)
  const downloadReportPDF = () => {
    window.print();
  };

  // Export Data to CSV
  const exportCSV = () => {
    if (analyzedMessages.length === 0) return;
    const headers = ['Message Index', 'User Input', 'Detected Intent', 'Emotions Breakdown'];
    const rows = analyzedMessages.map((msg, index) => {
      const emotionsStr = msg.analysis?.emotions
        ?.map(e => `${e.name} (${e.percentage}%)`)
        .join(' | ') || '';
      return [
        `Msg ${index + 1}`,
        `"${msg.content.replace(/"/g, '""')}"`,
        `"${(msg.analysis?.intent || 'Unknown').replace(/"/g, '""')}"`,
        `"${emotionsStr.replace(/"/g, '""')}"`
      ];
    });
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "thozhaa_insights_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (analyzedMessages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-transparent">
        <div className="w-16 h-16 bg-stone-200 rounded-full flex items-center justify-center mb-4 shadow-inner">
          <TrendingUp className="w-8 h-8 text-stone-600 animate-bounce" />
        </div>
        <h3 className="text-xl font-bold text-stone-850 mb-2">No Analysis Data Yet da</h3>
        <p className="text-stone-550 max-w-sm text-sm">
          Send some messages in Tanglish to Thozhaa in the Chat tab, and we'll map your emotional journey here!
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 h-full overflow-y-auto p-6 lg:p-8 print-container" style={{ backgroundColor: '#FDFDFB' }}>
      
      {/* Stylesheet for Printing */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: #1c1917 !important;
          }
          /* Hide app header, sidebars, settings select, and download buttons */
          header, nav, aside, .no-print, button, .download-bar {
            display: none !important;
          }
          /* Layout adjustments for full width printing */
          .print-container {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          .print-grid {
            grid-template-columns: 1fr !important;
            gap: 20px !important;
          }
          .card {
            border: 1px solid #e7e5e4 !important;
            box-shadow: none !important;
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Block with Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200/60 pb-6">
          <div>
            <h2 className="text-3xl font-extrabold text-stone-850 tracking-tight flex items-center gap-2">
              Emotional Insights <Sparkles className="w-6 h-6 text-yellow-500 fill-yellow-500/20" />
            </h2>
            <p className="text-stone-550 text-sm mt-1">Mental wellness tracking and conversational progression map.</p>
          </div>
          
          {/* Download Buttons Bar */}
          <div className="flex items-center gap-2 flex-wrap download-bar no-print">
            <button
              onClick={downloadChartPNG}
              className="flex items-center gap-2 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
              title="Download main graph as image"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Save Graph</span>
            </button>
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
              title="Export session logs as CSV spreadsheet"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={downloadReportPDF}
              className="flex items-center gap-2 bg-stone-850 hover:bg-stone-750 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer"
              title="Print or Save PDF wellness dossier"
            >
              <FileText className="w-4 h-4" />
              <span>Download PDF Report</span>
            </button>
          </div>
        </div>

        {/* Emotion Statistics Overview Cards */}
        {dominantEmotion && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0" 
                   style={{ backgroundColor: `${dominantEmotion.color}15`, color: dominantEmotion.color }}>
                📈
              </div>
              <div>
                <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Dominant Mood</p>
                <p className="text-lg font-extrabold text-stone-800 capitalize mt-0.5">{dominantEmotion.name}</p>
              </div>
            </div>
            
            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center text-xl shrink-0">
                💬
              </div>
              <div>
                <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Total Messages</p>
                <p className="text-lg font-extrabold text-stone-800 mt-0.5">{analyzedMessages.length} sentences</p>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl shrink-0">
                🎯
              </div>
              <div>
                <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Session Shift</p>
                <p className="text-lg font-extrabold text-stone-800 mt-0.5 truncate max-w-[150px]">
                  {analyzedMessages[0].analysis?.intent} → {analyzedMessages[analyzedMessages.length - 1].analysis?.intent}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print-grid">
          
          {/* Emotion Spline AreaChart */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200 p-6 shadow-sm flex flex-col card">
            <div className="mb-4">
              <h3 className="font-bold text-stone-850 text-lg">Emotional Waveform</h3>
              <p className="text-xs text-stone-400 mt-0.5 font-medium">Tracking intensity metrics over the timeline</p>
            </div>
            <div className="h-72 w-full flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    {uniqueEmotions.map(emotion => {
                      const color = getEmotionColor(emotion);
                      return (
                        <linearGradient key={emotion} id={`color-${emotion}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={color} stopOpacity={0.4}/>
                          <stop offset="95%" stopColor={color} stopOpacity={0}/>
                        </linearGradient>
                      );
                    })}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f4f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#888', fontWeight: 500 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#888', fontWeight: 500 }} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '16px', border: '1px solid #e7e5e4', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', fontFamily: 'sans-serif' }}
                    labelStyle={{ fontWeight: 'bold', color: '#1c1917' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 500 }} />
                  {uniqueEmotions.map(emotion => (
                    <Area 
                      key={emotion} 
                      type="monotone" 
                      dataKey={emotion} 
                      stroke={getEmotionColor(emotion)} 
                      fillOpacity={1}
                      fill={`url(#color-${emotion})`}
                      strokeWidth={2.5}
                      dot={{ r: 4, strokeWidth: 0, fill: getEmotionColor(emotion) }}
                      activeDot={{ r: 6 }}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Average Emotion Mix Donut PieChart */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm flex flex-col items-center justify-between card">
            <div className="w-full text-left self-start">
              <h3 className="font-bold text-stone-850 text-lg">Overall Emotion Mix</h3>
              <p className="text-xs text-stone-400 mt-0.5 font-medium">Cumulative emotion density distribution</p>
            </div>
            
            <div className="h-60 w-full relative flex items-center justify-center mt-4">
              {averageEmotions.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={averageEmotions}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {averageEmotions.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={(value) => `${value}%`} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-xs text-stone-400">No data</div>
              )}
              {/* Center donut label */}
              {dominantEmotion && (
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-3xl">{dominantEmotion.name === 'Stressed' ? '😰' : dominantEmotion.name === 'Sad' ? '😢' : dominantEmotion.name === 'Calm' ? '😌' : dominantEmotion.name === 'Happy' ? '😊' : '👤'}</span>
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mt-1">Main Mood</span>
                  <span className="text-sm font-extrabold text-stone-800 capitalize leading-none">{dominantEmotion.name}</span>
                </div>
              )}
            </div>

            {/* Custom Legend grid for alignment */}
            <div className="w-full grid grid-cols-2 gap-2 mt-4 text-xs font-semibold">
              {averageEmotions.slice(0, 4).map((entry, index) => (
                <div key={index} className="flex items-center gap-2 text-stone-700">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="truncate">{entry.name}</span>
                  <span className="text-stone-400 font-medium ml-auto">{entry.value}%</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Intent Timeline */}
        <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm card">
          <div className="mb-6">
            <h3 className="font-bold text-stone-850 text-lg">Intent Timeline</h3>
            <p className="text-xs text-stone-400 mt-0.5 font-medium">How your conversational goals and intentions evolved step-by-step</p>
          </div>

          <div className="relative border-l border-stone-200/80 ml-4 pl-6 space-y-6">
            {analyzedMessages.map((msg, index) => {
              const intent = msg.analysis?.intent || 'Unknown';
              const maxEmotion = msg.analysis?.emotions
                ? [...msg.analysis.emotions].sort((a, b) => b.percentage - a.percentage)[0]
                : null;

              return (
                <div key={msg.id} className="relative group">
                  
                  {/* Timeline bullet tag */}
                  <span className="absolute -left-[35px] top-1.5 flex items-center justify-center w-6 h-6 rounded-full bg-stone-800 text-white font-bold text-[10px] ring-4 ring-white shadow-sm transition-all group-hover:scale-110">
                    {index + 1}
                  </span>

                  {/* The Timeline Card */}
                  <div className="bg-stone-50/50 hover:bg-stone-50 border border-stone-200/50 rounded-2xl p-4 sm:p-5 transition-all flex flex-col sm:flex-row sm:items-start gap-4">
                    
                    {/* Intent Tag & Message Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-bold uppercase tracking-wider ${getIntentBadgeStyle(intent)}`}>
                          {intent}
                        </span>
                        
                        {/* Dominant emotion for this message */}
                        {maxEmotion && (
                          <span className="text-[11px] text-stone-500 font-semibold bg-white px-2 py-0.5 border border-stone-200 rounded-md shadow-2xs">
                            <span className="mr-1" style={{ color: getEmotionColor(maxEmotion.name) }}>●</span>
                            {maxEmotion.name}: {maxEmotion.percentage}%
                          </span>
                        )}
                      </div>
                      
                      <p className="text-sm text-stone-800 leading-relaxed italic pr-4">
                        "{msg.content}"
                      </p>
                    </div>

                    {/* Timestamp */}
                    <span className="text-[10px] text-stone-400 font-semibold shrink-0 uppercase tracking-tighter mt-1">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
