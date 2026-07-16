import React from "react";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { StudentProfile } from "../types";

// High-fidelity custom brand SVGs matching the user's reference image

export const InstagramIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] shadow-md relative transition-all duration-300">
    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
  </div>
);

export const WhatsAppIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[#25D366] shadow-md relative transition-all duration-300">
    <svg className="w-6 h-6 text-white fill-white" viewBox="0 0 24 24">
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.413 9.863-9.847.002-2.63-1.023-5.101-2.887-6.968-1.864-1.866-4.342-2.892-6.97-2.893-5.44 0-9.866 4.414-9.869 9.848-.001 1.761.461 3.479 1.337 5.004L1.87 22.13l4.777-1.254a9.8 9.8 0 0 0 .001.001zM17.56 14.14c-.303-.151-1.793-.883-2.057-.979-.264-.096-.456-.143-.647.143-.19.287-.738.932-.905 1.123-.166.19-.332.214-.635.063-1.015-.51-2.008-1.066-2.87-1.808-.67-.577-1.247-1.214-1.636-1.884-.19-.328-.02-.505.145-.67.148-.148.332-.387.498-.581.165-.194.22-.332.332-.553.111-.221.056-.414-.028-.565-.084-.151-.647-1.558-.887-2.133-.233-.561-.47-.485-.647-.494-.167-.008-.36-.01-.553-.01-.193 0-.508.073-.774.364-.265.291-1.015.992-1.015 2.42s1.037 2.81 1.182 3.003c.145.194 2.041 3.116 4.945 4.37.691.299 1.231.478 1.651.611.694.221 1.326.19 1.826.115.556-.083 1.793-.733 2.048-1.442.254-.71.254-1.319.178-1.442-.076-.123-.282-.196-.585-.347z"/>
    </svg>
  </div>
);

export const TikTokIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-black shadow-md relative transition-all duration-300">
    <div className="relative w-6 h-6">
      {/* 3D Stereoscopic Red offset */}
      <svg className="absolute -top-[1px] -left-[1px] w-6 h-6 text-[#fe0979]" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.95-1.72-.1.65-.17 1.32-.17 1.98 0 2.54-.73 5.08-2.14 7.21-1.4 2.13-3.6 3.79-6.11 4.54-2.51.74-5.28.61-7.7-.38C.1 20.64-1.3 18.52-1.78 16c-.48-2.51-.1-5.17 1.07-7.38C.46 6.4 2.47 4.7 4.81 4c2.34-.7 4.9-.44 7.07.74.09-1.57.12-3.14.12-4.72h.52z"/>
      </svg>
      {/* 3D Stereoscopic Cyan offset */}
      <svg className="absolute top-[1px] left-[1px] w-6 h-6 text-[#00f2fe]" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.95-1.72-.1.65-.17 1.32-.17 1.98 0 2.54-.73 5.08-2.14 7.21-1.4 2.13-3.6 3.79-6.11 4.54-2.51.74-5.28.61-7.7-.38C.1 20.64-1.3 18.52-1.78 16c-.48-2.51-.1-5.17 1.07-7.38C.46 6.4 2.47 4.7 4.81 4c2.34-.7 4.9-.44 7.07.74.09-1.57.12-3.14.12-4.72h.52z"/>
      </svg>
      {/* White main glyph on top */}
      <svg className="absolute top-0 left-0 w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.95-1.72-.1.65-.17 1.32-.17 1.98 0 2.54-.73 5.08-2.14 7.21-1.4 2.13-3.6 3.79-6.11 4.54-2.51.74-5.28.61-7.7-.38C.1 20.64-1.3 18.52-1.78 16c-.48-2.51-.1-5.17 1.07-7.38C.46 6.4 2.47 4.7 4.81 4c2.34-.7 4.9-.44 7.07.74.09-1.57.12-3.14.12-4.72h.52z"/>
      </svg>
    </div>
  </div>
);

export const YouTubeIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[#FF0000] shadow-md relative transition-all duration-300">
    <svg className="w-6 h-6 text-white fill-white" viewBox="0 0 24 24">
      <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.516 0-9.387.507a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.507 9.387.507 9.387.507s7.517 0 9.387-.507a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  </div>
);

export const TwitterIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[#111111] border border-white/10 shadow-md relative transition-all duration-300">
    <svg className="w-5 h-5 text-white fill-white" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  </div>
);

export const LinkedInIcon = () => (
  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[#0a66c2] shadow-md relative transition-all duration-300">
    <svg className="w-6 h-6 text-white fill-white" viewBox="0 0 24 24">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
    </svg>
  </div>
);

interface CustomSocialIconsProps {
  profile: StudentProfile;
  isEditable?: boolean;
  onEditClick?: () => void;
}

export const CustomSocialIcons: React.FC<CustomSocialIconsProps> = ({
  profile,
  isEditable = false,
  onEditClick
}) => {
  // Parse and build valid links
  const getInstagramLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") ? val : `https://instagram.com/${val.replace("@", "")}`;
  };

  const getWhatsAppLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") || val.includes("wa.me")
      ? (val.startsWith("http") ? val : `https://${val}`)
      : `https://wa.me/${val.replace(/[^0-9]/g, "")}`;
  };

  const getTikTokLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") ? val : `https://tiktok.com/@${val.replace("@", "")}`;
  };

  const getYouTubeLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") ? val : `https://youtube.com/@${val.replace("@", "")}`;
  };

  const getTwitterLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") ? val : `https://x.com/${val.replace("@", "")}`;
  };

  const getLinkedInLink = (val?: string) => {
    if (!val) return "";
    return val.startsWith("http") ? val : `https://${val}`;
  };

  const items = [
    {
      id: "instagram",
      name: "Instagram",
      val: profile.instagram,
      link: getInstagramLink(profile.instagram),
      render: <InstagramIcon />,
      color: "rgba(225,48,108,0.5)"
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      val: profile.whatsapp,
      link: getWhatsAppLink(profile.whatsapp),
      render: <WhatsAppIcon />,
      color: "rgba(37,211,102,0.5)"
    },
    {
      id: "tiktok",
      name: "TikTok",
      val: profile.tiktok,
      link: getTikTokLink(profile.tiktok),
      render: <TikTokIcon />,
      color: "rgba(0,242,254,0.5)"
    },
    {
      id: "youtube",
      name: "YouTube",
      val: profile.youtube,
      link: getYouTubeLink(profile.youtube),
      render: <YouTubeIcon />,
      color: "rgba(255,0,0,0.5)"
    },
    {
      id: "twitter",
      name: "Twitter / X",
      val: profile.twitter,
      link: getTwitterLink(profile.twitter),
      render: <TwitterIcon />,
      color: "rgba(255,255,255,0.25)"
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      val: profile.linkedin,
      link: getLinkedInLink(profile.linkedin),
      render: <LinkedInIcon />,
      color: "rgba(10,102,194,0.5)"
    }
  ];

  return (
    <div className="w-full bg-slate-950/40 border border-white/5 rounded-2xl p-4 mt-4 text-center">
      <h4 className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3 text-left">
        Connected Networks
      </h4>
      <div className="flex flex-wrap justify-center gap-3.5">
        {items.map((item) => {
          const isConnected = !!item.val;

          if (isConnected) {
            return (
              <motion.a
                key={item.id}
                href={item.link}
                target="_blank"
                rel="noreferrer noopener"
                className="group relative flex flex-col items-center cursor-pointer"
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                {/* Glow effect matching brand */}
                <div
                  className="absolute inset-0 rounded-2xl blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ backgroundColor: item.color }}
                />
                
                {/* Visual Icon */}
                <div className="relative z-10">
                  {item.render}
                </div>

                {/* Tooltip on hover */}
                <div className="absolute bottom-[-32px] left-1/2 -translate-x-1/2 scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-200 bg-slate-900 border border-white/10 text-white font-mono text-[9px] px-2 py-0.5 rounded shadow-xl whitespace-nowrap z-50 pointer-events-none">
                  {item.name}
                </div>
              </motion.a>
            );
          } else if (isEditable) {
            // Placeholder button to connect this network
            return (
              <motion.button
                key={item.id}
                onClick={onEditClick}
                className="group relative flex flex-col items-center cursor-pointer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {/* Grayscale render + Plus sign */}
                <div className="relative z-10 grayscale opacity-30 group-hover:opacity-60 transition-all duration-300">
                  {item.render}
                  <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center">
                    <Plus className="w-5 h-5 text-white stroke-[3px]" />
                  </div>
                </div>

                {/* Tooltip on hover */}
                <div className="absolute bottom-[-32px] left-1/2 -translate-x-1/2 scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-200 bg-slate-900 border border-white/10 text-indigo-300 font-mono text-[9px] px-2 py-0.5 rounded shadow-xl whitespace-nowrap z-50 pointer-events-none">
                  + Connect {item.name}
                </div>
              </motion.button>
            );
          } else {
            // Disabled gray item for external viewers
            return (
              <div
                key={item.id}
                className="relative flex flex-col items-center opacity-15 grayscale pointer-events-none"
                title={`${item.name} not connected`}
              >
                {item.render}
              </div>
            );
          }
        })}
      </div>
    </div>
  );
};
