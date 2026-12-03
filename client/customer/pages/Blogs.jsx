import { Link } from "react-router-dom";
import NewsletterForm from "../src/components/NewsletterForm.jsx";
import { usePublishedBlogs, blogPath } from "../src/lib/publishedBlogs.js";
import { useWebsiteContent, cmsText, cmsHidden } from "../src/lib/websiteContent.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useRef, useState } from "react";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "bl-page":
    "[@layer_rvn]:[--bl-cyan:#00e7e8] [@layer_rvn]:[min-height:100vh] [@layer_rvn]:[background:radial-gradient(ellipse_at_0_55%,#40235d35,transparent_40%),radial-gradient(ellipse_at_100%_65%,#073a563a,transparent_45%),linear-gradient(120deg,#081326,#030f1b_70%)] [@layer_rvn]:[color:#f5f4fc] [@layer_rvn]:[font:16px/1.45_'Barlow',Arial,sans-serif] [@layer_rvn]:overflow-hidden [@layer_rvo]:[&_*]:box-border [@layer_rvp]:[&_h1]:[margin:0] [@layer_rvq]:[&_h2]:[margin:0] [@layer_rvr]:[&_h3]:[margin:0] [@layer_rvs]:[&_p]:[margin:0] [@layer_rvt]:[&_a]:[color:inherit] [@layer_rvt]:[&_a]:no-underline [@layer_rvu]:[&_button]:[font:inherit] [@layer_rvv]:[&_input]:[font:inherit] [@layer_rvw]:[&_button]:cursor-pointer [@layer_rvx]:[&_svg]:[width:23px] [@layer_rvx]:[&_svg]:[height:23px] [@layer_rvx]:[&_svg]:shrink-0 [@layer_rvy]:[&_:focus-visible]:[outline:2px_solid_var(--bl-cyan)] [@layer_rvy]:[&_:focus-visible]:[outline-offset:4px] motion-reduce:[@layer_r13w]:[&_*]:[transition:none] motion-reduce:[@layer_r13w]:[&_*]:[scroll-behavior:auto]",
  "bl-container":
    "[@layer_rvz]:[width:min(1280px,89%)] [@layer_rvz]:[margin-inline:auto] max-[1000px]:[@layer_rzs]:[width:90%] max-[420px]:[@layer_r12z]:[width:91%]",
  "bl-announcement":
    "[@layer_rw0]:[height:34px] [@layer_rw0]:[background:#03162a] [@layer_rw0]:flex [@layer_rw0]:items-center [@layer_rw0]:justify-center [@layer_rw0]:[gap:7px] [@layer_rw0]:[font-size:12px] [@layer_rw0]:relative [@layer_rw1]:[&>span]:[padding-inline:23px] [@layer_rw1]:[&>span]:[font-size:21px] [@layer_rw2]:[&_svg]:[width:21px] [@layer_rw2]:[&_svg]:[height:21px] [@layer_rw2]:[&_svg]:[color:var(--bl-cyan)] [@layer_rw3]:[&>div]:absolute [@layer_rw3]:[&>div]:[right:8%] [@layer_rw3]:[&>div]:flex [@layer_rw3]:[&>div]:[gap:10px] [@layer_rw3]:[&>div]:[font-size:11px] max-[1000px]:[@layer_r10o]:[&>div]:[right:5%] max-[1000px]:[@layer_r10o]:[&>div]:[font-size:10px] max-[650px]:[@layer_r11r]:[font-size:10px] max-[650px]:[@layer_r11r]:[height:30px] max-[650px]:[@layer_r11s]:[&>span]:[padding-inline:13px] max-[650px]:[@layer_r11t]:[&>div]:hidden",
  "bl-header":
    "[@layer_rw4]:[height:78px] [@layer_rw4]:flex [@layer_rw4]:items-center [@layer_rw4]:justify-between [@layer_rw4]:[gap:35px] [@layer_rw4]:relative [@layer_rw4]:[z-index:3] [@layer_rwc]:[&_nav]:flex [@layer_rwc]:[&_nav]:items-center [@layer_rwc]:[&_nav]:[gap:32px] [@layer_rwc]:[&_nav]:[font-size:14px] [@layer_rwc]:[&_nav]:font-medium [@layer_rwd]:[&_nav>a]:[padding:10px_0] [@layer_rwd]:[&_nav>a]:relative [@layer_rwe]:[&_nav>a[aria-current=page]]:[color:#7ff2f5] [@layer_rwg]:[&_nav>a:hover]:[color:var(--bl-cyan)] max-[1200px]:[@layer_rzc]:[&_nav]:[gap:25px] max-[1200px]:[@layer_rzc]:[&_nav]:[font-size:13px] max-[1000px]:[@layer_rzt]:[&_nav]:[gap:19px] max-[1000px]:[@layer_rzt]:[&_nav]:[font-size:12px] max-[800px]:[@layer_r10p]:[&_nav]:[gap:14px] max-[800px]:[@layer_r10p]:[&_nav]:[font-size:11px] max-[800px]:[@layer_r10s]:[gap:25px] max-[650px]:[@layer_r11u]:[height:72px] max-[650px]:[@layer_r11v]:[&_nav]:hidden max-[650px]:[@layer_r11v]:[&_nav]:absolute max-[650px]:[@layer_r11v]:[&_nav]:[top:68px] max-[650px]:[@layer_r11v]:[&_nav]:[left:0] max-[650px]:[@layer_r11v]:[&_nav]:[right:0] max-[650px]:[@layer_r11v]:[&_nav]:[border:1px_solid_#28405d] max-[650px]:[@layer_r11v]:[&_nav]:[border-radius:9px] max-[650px]:[@layer_r11v]:[&_nav]:[background:#071629] max-[650px]:[@layer_r11v]:[&_nav]:[padding:20px] max-[650px]:[@layer_r11v]:[&_nav]:flex-wrap max-[650px]:[@layer_r11v]:[&_nav]:[gap:20px] max-[650px]:[@layer_r11v]:[&_nav]:[font-size:13px] max-[650px]:[@layer_r11w]:[&_nav.ui-is-open]:flex max-[420px]:[@layer_r130]:[gap:20px]",
  "bl-logo":
    "[@layer_rw5]:flex [@layer_rw5]:flex-col [@layer_rw5]:items-center [@layer_rw5]:[width:max-content] [@layer_rw5]:[line-height:1] [@layer_rw6]:[&>span]:[font-family:'Caveat',cursive] [@layer_rw6]:[&>span]:font-bold [@layer_rw6]:[&>span]:[color:var(--bl-cyan)] [@layer_rw6]:[&>span]:[font-size:31px] [@layer_rw6]:[&>span]:relative [@layer_rw6]:[&>span]:[height:29px] [@layer_rw6]:[&>span]:[transform:rotate(-7deg)] [@layer_rwb]:[&_strong]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rwb]:[&_strong]:[font-size:25px] [@layer_rwb]:[&_strong]:font-extrabold [@layer_rwb]:[&_strong]:whitespace-nowrap max-[1000px]:[@layer_rzv]:[&_strong]:[font-size:22px] max-[650px]:[@layer_r11y]:[&>span]:[font-size:29px] max-[650px]:[@layer_r11y]:[&>span]:[height:27px] max-[650px]:[@layer_r121]:[&_strong]:[font-size:21px] max-[420px]:[@layer_r132]:[&_strong]:[font-size:19px]",
  "bl-footer":
    "[@layer_rwh]:[&_a:hover]:[color:var(--bl-cyan)] [@layer_ryl]:[background:linear-gradient(110deg,#020b15,#00111b)] [@layer_ryl]:[border-top:1px_solid_#122038] [@layer_ryl]:[margin-top:0] [@layer_ryn]:[&_.ui-bl-logo]:items-center [@layer_ryq]:[&_.ui-bl-logo_strong]:[font-size:25px] [@layer_rys]:[&_h3]:[font-size:15px] [@layer_rys]:[&_h3]:font-semibold [@layer_rys]:[&_h3]:[margin-bottom:9px] max-[1000px]:[@layer_r10g]:[&_h3]:[font-size:13px] max-[1000px]:[@layer_r10m]:[&_.ui-bl-logo_strong]:[font-size:22px] max-[800px]:[@layer_r11l]:[&_h3]:[font-size:15px] max-[420px]:[@layer_r13p]:[&_.ui-bl-logo_strong]:[font-size:23px]",
  "bl-actions":
    "[@layer_rwi]:flex [@layer_rwi]:items-center [@layer_rwi]:[gap:28px] [@layer_rwj]:[&_button]:flex [@layer_rwj]:[&_button]:[padding:0] [@layer_rwj]:[&_button]:[background:none] [@layer_rwj]:[&_button]:[border:0] [@layer_rwj]:[&_button]:[color:white] [@layer_rwk]:[&_svg]:[width:26px] [@layer_rwk]:[&_svg]:[height:26px] [@layer_rwl]:[&_.ui-bl-menu]:hidden max-[1000px]:[@layer_rzu]:[gap:22px] max-[800px]:[@layer_r10q]:[gap:18px] max-[800px]:[@layer_r10r]:[&_svg]:[width:23px] max-[800px]:[@layer_r10r]:[&_svg]:[height:23px] max-[650px]:[@layer_r11x]:[&_.ui-bl-menu]:flex max-[650px]:[@layer_r122]:[gap:21px] max-[650px]:[@layer_r123]:[&_svg]:[width:22px] max-[650px]:[@layer_r123]:[&_svg]:[height:22px] max-[420px]:[@layer_r131]:[gap:17px]",
  "bl-cart":
    "[@layer_rwm]:relative [@layer_rwn]:[&_small]:absolute [@layer_rwn]:[&_small]:[right:-7px] [@layer_rwn]:[&_small]:[top:-6px] [@layer_rwn]:[&_small]:[height:16px] [@layer_rwn]:[&_small]:[width:16px] [@layer_rwn]:[&_small]:grid [@layer_rwn]:[&_small]:[place-items:center] [@layer_rwn]:[&_small]:[font-size:9px] [@layer_rwn]:[&_small]:[background:var(--bl-cyan)] [@layer_rwn]:[&_small]:[color:#003b44] [@layer_rwn]:[&_small]:[border-radius:50%]",
  "bl-hero":
    "[@layer_rwo]:[padding:42px_0_68px] [@layer_rwo]:[background:radial-gradient(ellipse_at_92%_15%,#5e226b40,transparent_45%),radial-gradient(ellipse_at_0_50%,#25588738,transparent_45%),linear-gradient(100deg,#081020,#051322_60%,#0b1630)] [@layer_rwo]:relative [@layer_rwq]:[&_h1]:[font-family:'Caveat',cursive] [@layer_rwq]:[&_h1]:font-bold [@layer_rwq]:[&_h1]:[font-size:clamp(65px,7.3vw,108px)] [@layer_rwq]:[&_h1]:[line-height:1.05] [@layer_rwq]:[&_h1]:[letter-spacing:2px] [@layer_rwq]:[&_h1]:[background:linear-gradient(100deg,#c995f8,#a3abfa_32%,#0fe9cf_65%)] [@layer_rwq]:[&_h1]:[background-clip:text] [@layer_rwq]:[&_h1]:[color:transparent] [@layer_rwq]:[&_h1]:[width:fit-content] [@layer_rwq]:[&_h1]:relative [@layer_rwq]:[&_h1]:[z-index:1] [@layer_rwr]:[&_h2]:[font-size:23px] [@layer_rwr]:[&_h2]:font-semibold [@layer_rwr]:[&_h2]:[margin:15px_0_12px] [@layer_rwr]:[&_h2]:relative [@layer_rwr]:[&_h2]:[z-index:1] [@layer_rws]:[&_p]:[font-size:17px] [@layer_rws]:[&_p]:[line-height:1.45] [@layer_rws]:[&_p]:[color:#d9daeb] [@layer_rws]:[&_p]:relative [@layer_rws]:[&_p]:[z-index:1] max-[800px]:[@layer_r10t]:[padding-top:35px] max-[800px]:[@layer_r10u]:[&_h1]:[font-size:73px] max-[800px]:[@layer_r10v]:[&_h2]:[font-size:20px] max-[800px]:[@layer_r10w]:[&_p]:[font-size:15px] max-[650px]:[@layer_r124]:[padding:30px_0_60px] max-[650px]:[@layer_r125]:[&_h1]:[font-size:68px] max-[650px]:[@layer_r125]:[&_h1]:[letter-spacing:1px] max-[650px]:[@layer_r126]:[&_h2]:[font-size:18px] max-[650px]:[@layer_r126]:[&_h2]:[max-width:410px] max-[650px]:[@layer_r126]:[&_h2]:[margin-top:13px] max-[650px]:[@layer_r127]:[&_p]:[font-size:14px] max-[650px]:[@layer_r127]:[&_p]:[max-width:440px] max-[420px]:[@layer_r133]:[&_h1]:[font-size:57px] max-[420px]:[@layer_r134]:[&_h2]:[font-size:17px] max-[420px]:[@layer_r134]:[&_h2]:[line-height:1.3] max-[420px]:[@layer_r135]:[&_p]:[font-size:13px]",
  "bl-main": "[@layer_rwt]:relative [@layer_rwt]:[margin-top:-35px]",
  "bl-featured":
    "[@layer_rwu]:grid [@layer_rwu]:[grid-template-columns:1.13fr_1fr] [@layer_rwu]:[gap:32px] [@layer_rwu]:[padding:9px] [@layer_rwu]:[border:1px_solid_#086d83] [@layer_rwu]:[border-radius:12px] [@layer_rwu]:[background:linear-gradient(125deg,#071123,#031923)] [@layer_rwu]:[box-shadow:0_0_22px_#0003] [@layer_rx4]:[&>.ui-bl-article-image]:[aspect-ratio:auto] [@layer_rx4]:[&>.ui-bl-article-image]:[min-height:330px] [@layer_rx4]:[&>.ui-bl-article-image]:[border-radius:8px] [@layer_rxd]:[&_h2]:[font-family:'Caveat',cursive] [@layer_rxd]:[&_h2]:[font-size:39px] [@layer_rxd]:[&_h2]:font-bold [@layer_rxd]:[&_h2]:[line-height:1.02] [@layer_rxd]:[&_h2]:[margin:13px_0_15px] [@layer_rxd]:[&_h2]:[max-width:460px] [@layer_rxe]:[&_p]:[font-size:17px] [@layer_rxe]:[&_p]:[color:#c9d0e1] [@layer_rxe]:[&_p]:[line-height:1.5] [@layer_rxe]:[&_p]:[margin-bottom:24px] max-[1200px]:[@layer_rzh]:[gap:25px] max-[1200px]:[@layer_rzi]:[&_h2]:[font-size:36px] max-[1200px]:[@layer_rzj]:[&_p]:[font-size:16px] max-[1000px]:[@layer_rzw]:[gap:24px] max-[1000px]:[@layer_rzx]:[&>.ui-bl-article-image]:[min-height:320px] max-[1000px]:[@layer_rzy]:[&_h2]:[font-size:34px] max-[1000px]:[@layer_rzz]:[&_p]:[font-size:15px] max-[800px]:[@layer_r10x]:[gap:20px] max-[800px]:[@layer_r10x]:[grid-template-columns:1fr_1fr] max-[800px]:[@layer_r10z]:[&_h2]:[font-size:31px] max-[800px]:[@layer_r110]:[&_p]:[font-size:14px] max-[800px]:[@layer_r110]:[&_p]:[margin-bottom:18px] max-[800px]:[@layer_r111]:[&>.ui-bl-article-image]:[min-height:315px] max-[800px]:[@layer_r112]:[&_.ui-bl-article-meta]:flex-wrap max-[800px]:[@layer_r112]:[&_.ui-bl-article-meta]:[gap:9px] max-[650px]:[@layer_r129]:[grid-template-columns:1fr] max-[650px]:[@layer_r129]:[gap:0] max-[650px]:[@layer_r129]:[padding:8px] max-[650px]:[@layer_r12a]:[&>.ui-bl-article-image]:[min-height:235px] max-[650px]:[@layer_r12c]:[&_.ui-bl-article-meta]:flex-nowrap max-[650px]:[@layer_r12d]:[&_h2]:[font-size:36px] max-[650px]:[@layer_r12d]:[&_h2]:[max-width:100%] max-[650px]:[@layer_r12d]:[&_h2]:[margin-block:14px] max-[650px]:[@layer_r12e]:[&_p]:[font-size:15px] max-[650px]:[@layer_r12e]:[&_p]:[line-height:1.45] max-[420px]:[@layer_r13f]:[&_h2]:[font-size:33px] max-[420px]:[@layer_r13g]:[&_p]:[font-size:14px] max-[420px]:[@layer_r13h]:[&>.ui-bl-article-image]:[min-height:200px]",
  "bl-article-image":
    "[@layer_rwv]:relative [@layer_rwv]:[aspect-ratio:2.4] [@layer_rwv]:[background:radial-gradient(ellipse_at_25%_80%,#16709248,transparent_65%),radial-gradient(ellipse_at_85%_10%,#7a236b35,transparent_65%),#101b2c] [@layer_rwv]:overflow-hidden [@layer_rwv]:[border-radius:8px_8px_0_0] [@layer_rx3]:[&_img]:[width:100%] [@layer_rx3]:[&_img]:[height:100%] [@layer_rx3]:[&_img]:[object-fit:cover] max-[800px]:[@layer_r11q]:[aspect-ratio:2.1] max-[420px]:[@layer_r137]:[aspect-ratio:2.2]",
  "bl-image-hookah":
    "[@layer_rww]:[background:radial-gradient(ellipse_at_30%_10%,#81572c45,transparent_60%),radial-gradient(ellipse_at_90%_90%,#57326b40,transparent_60%),#111b27]",
  "bl-image-tobacco":
    "[@layer_rwx]:[background:radial-gradient(ellipse_at_50%_50%,#8953294a,transparent_70%),#161b25]",
  "bl-image-lifestyle":
    "[@layer_rwy]:[background:radial-gradient(ellipse_at_50%_40%,#244e9145,transparent_60%),#101725]",
  "bl-image-guides":
    "[@layer_rwz]:[background:radial-gradient(ellipse_at_80%_70%,#8d226045,transparent_60%),#10182c]",
  "bl-image-placeholder":
    "[@layer_rx0]:absolute [@layer_rx0]:[inset:0] [@layer_rx0]:flex [@layer_rx0]:flex-col [@layer_rx0]:items-center [@layer_rx0]:justify-center [@layer_rx0]:[gap:10px] [@layer_rx0]:[color:#7790ad] [@layer_rx1]:[&_svg]:[width:35px] [@layer_rx1]:[&_svg]:[height:35px] [@layer_rx1]:[&_svg]:[stroke-width:1] [@layer_rx2]:[&_span]:[font-size:11px] [@layer_rx2]:[&_span]:[letter-spacing:.5px]",
  "bl-featured-label":
    "[@layer_rx5]:absolute [@layer_rx5]:[left:12px] [@layer_rx5]:[top:12px] [@layer_rx5]:[border:1px_solid_var(--bl-cyan)] [@layer_rx5]:[border-radius:7px] [@layer_rx5]:[padding:4px_10px] [@layer_rx5]:[background:#020e19d9] [@layer_rx5]:[color:var(--bl-cyan)] [@layer_rx5]:[font-size:13px] [@layer_rx5]:font-bold max-[650px]:[@layer_r12f]:[font-size:11px]",
  "bl-featured-copy":
    "[@layer_rx6]:[padding:18px_15px_14px_0] [@layer_rx6]:flex [@layer_rx6]:flex-col [@layer_rx6]:items-start [@layer_rx6]:justify-center max-[1000px]:[@layer_r100]:[padding-right:12px] max-[800px]:[@layer_r10y]:[padding:12px_9px_12px_0] max-[650px]:[@layer_r12b]:[padding:20px_12px_17px] max-[420px]:[@layer_r13e]:[padding:17px_10px]",
  "bl-article-meta":
    "[@layer_rx7]:flex [@layer_rx7]:items-center [@layer_rx7]:justify-between [@layer_rx7]:[gap:10px] [@layer_rx7]:[width:100%] [@layer_rxc]:[&_i]:not-italic",
  "bl-badge":
    "[@layer_rx8]:inline-flex [@layer_rx8]:[border:1px_solid_#eb78fa] [@layer_rx8]:[color:#e798fb] [@layer_rx8]:[border-radius:9px] [@layer_rx8]:[padding:2px_12px] [@layer_rx8]:[font-size:13px] [@layer_rx8]:[line-height:1.2] [@layer_rx8]:whitespace-nowrap [@layer_rx8]:font-medium",
  "bl-category-tobacco":
    "[@layer_rx9]:[border-color:#f6ad35] [@layer_rx9]:[color:#ffbf58]",
  "bl-category-guides":
    "[@layer_rxa]:[border-color:var(--bl-cyan)] [@layer_rxa]:[color:var(--bl-cyan)]",
  "bl-button":
    "[@layer_rxf]:inline-flex [@layer_rxf]:items-center [@layer_rxf]:justify-center [@layer_rxf]:[gap:10px] [@layer_rxf]:[border:0] [@layer_rxf]:[border-radius:5px] [@layer_rxf]:[background:linear-gradient(100deg,#00edce,#00dbe9)] [@layer_rxf]:[box-shadow:0_0_17px_#00e7e845] [@layer_rxf]:[padding:11px_30px] [@layer_rxf]:[font-size:14px] [@layer_rxf]:font-bold [@layer_rxf]:whitespace-nowrap [@layer_rxg]:[&_svg]:[width:19px] [@layer_rxg]:[&_svg]:[height:19px] [@layer_rxh]:[&:hover]:[box-shadow:0_0_25px_#00e7e880]",
  "bl-articles": "[@layer_rxi]:[scroll-margin-top:20px]",
  "bl-toolbar":
    "[@layer_rxj]:flex [@layer_rxj]:items-center [@layer_rxj]:justify-between [@layer_rxj]:[gap:30px] [@layer_rxj]:[padding:30px_0_26px] max-[1200px]:[@layer_rzf]:[gap:20px] max-[1000px]:[@layer_r102]:[gap:15px] max-[800px]:[@layer_r113]:flex-wrap max-[800px]:[@layer_r113]:[gap:17px] max-[800px]:[@layer_r113]:[padding-top:25px] max-[650px]:[@layer_r12i]:[padding-bottom:20px]",
  "bl-tabs":
    "[@layer_rxk]:flex [@layer_rxk]:items-center [@layer_rxk]:[gap:14px] [@layer_rxl]:[&_button]:[background:#07101d] [@layer_rxl]:[&_button]:[color:#e3e8f3] [@layer_rxl]:[&_button]:[border:1px_solid_#2e3c56] [@layer_rxl]:[&_button]:[border-radius:15px] [@layer_rxl]:[&_button]:[font-size:13px] [@layer_rxl]:[&_button]:[padding:10px_23px] [@layer_rxl]:[&_button]:[min-width:105px] [@layer_rxm]:[&_button.ui-selected]:[border-color:var(--bl-cyan)] [@layer_rxm]:[&_button.ui-selected]:[color:var(--bl-cyan)] [@layer_rxm]:[&_button.ui-selected]:[box-shadow:inset_0_0_18px_#00e7e815,0_0_7px_#00e7e819] [@layer_rxn]:[&_button:hover]:[border-color:#179ba5] max-[1200px]:[@layer_rzd]:[gap:12px] max-[1200px]:[@layer_rze]:[&_button]:[padding:9px_20px] max-[1200px]:[@layer_rze]:[&_button]:[min-width:93px] max-[1000px]:[@layer_r103]:[gap:10px] max-[1000px]:[@layer_r104]:[&_button]:[padding:9px_17px] max-[1000px]:[@layer_r104]:[&_button]:[min-width:80px] max-[1000px]:[@layer_r104]:[&_button]:[font-size:12px] max-[800px]:[@layer_r114]:justify-between max-[800px]:[@layer_r114]:[width:100%] max-[800px]:[@layer_r115]:[&_button]:[min-width:0] max-[800px]:[@layer_r115]:[&_button]:[flex:1] max-[650px]:[@layer_r12g]:flex-wrap max-[650px]:[@layer_r12g]:justify-start max-[650px]:[@layer_r12g]:[gap:9px] max-[650px]:[@layer_r12h]:[&_button]:[flex:0_0_calc((100%_-_18px)/3)] max-[650px]:[@layer_r12h]:[&_button]:[padding:10px_14px] max-[650px]:[@layer_r12h]:[&_button]:[font-size:12px]",
  "bl-search":
    "[@layer_rxo]:flex [@layer_rxo]:items-center [@layer_rxo]:[gap:10px] [@layer_rxo]:[border:1px_solid_#475975] [@layer_rxo]:[background:#04121f] [@layer_rxo]:[border-radius:10px] [@layer_rxo]:[padding:9px_12px] [@layer_rxo]:[width:285px] [@layer_rxo]:[max-width:100%] [@layer_rxp]:[&_svg]:[height:21px] [@layer_rxp]:[&_svg]:[width:21px] [@layer_rxq]:[&_input]:[background:none] [@layer_rxq]:[&_input]:[border:0] [@layer_rxq]:[&_input]:[outline:none] [@layer_rxq]:[&_input]:[color:#ebf5fa] [@layer_rxq]:[&_input]:[font-size:12px] [@layer_rxq]:[&_input]:[min-width:0] [@layer_rxq]:[&_input]:[width:100%] [@layer_rxs]:[&:focus-within]:[border-color:var(--bl-cyan)] max-[1200px]:[@layer_rzg]:[width:260px] max-[1000px]:[@layer_r105]:[width:230px] max-[800px]:[@layer_r116]:[width:100%]",
  "bl-article-grid":
    "[@layer_rxt]:grid [@layer_rxt]:[grid-template-columns:repeat(3,minmax(0,1fr))] [@layer_rxt]:[gap:25px_23px] max-[1000px]:[@layer_r106]:[gap:22px_20px] max-[800px]:[@layer_r117]:[grid-template-columns:repeat(2,minmax(0,1fr))] max-[650px]:[@layer_r12j]:[gap:20px_15px] max-[420px]:[@layer_r136]:[grid-template-columns:1fr]",
  "bl-article-card":
    "[@layer_rxu]:[border:1px_solid_#344160] [@layer_rxu]:[border-radius:9px] [@layer_rxu]:overflow-hidden [@layer_rxu]:[background:linear-gradient(125deg,#0f1428,#031522)] [@layer_rxu]:flex [@layer_rxu]:flex-col [@layer_rxu]:[transition:border-color_.2s] [@layer_rxv]:[&:hover]:[border-color:#148e9d]",
  "bl-card-copy":
    "[@layer_rxw]:[padding:13px_19px_15px] [@layer_rxw]:flex [@layer_rxw]:flex-col [@layer_rxw]:[flex:1] [@layer_rxw]:items-start [@layer_rxx]:[&_.ui-bl-article-meta]:[margin-bottom:9px] [@layer_rxy]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rxy]:[&_h2]:[font-size:25px] [@layer_rxy]:[&_h2]:font-semibold [@layer_rxy]:[&_h2]:[line-height:1.08] [@layer_rxy]:[&_h2]:[margin-bottom:8px] [@layer_rxz]:[&_p]:[font-size:16px] [@layer_rxz]:[&_p]:[line-height:1.35] [@layer_rxz]:[&_p]:[color:#c8cee0] [@layer_rxz]:[&_p]:[margin-bottom:12px] [@layer_ry3]:[&_.ui-bl-badge]:[font-size:12px] [@layer_ry3]:[&_.ui-bl-badge]:[padding:2px_10px] max-[1200px]:[@layer_rzk]:[padding:13px_17px] max-[1200px]:[@layer_rzl]:[&_h2]:[font-size:23px] max-[1200px]:[@layer_rzm]:[&_p]:[font-size:15px] max-[1000px]:[@layer_r107]:[padding:12px_14px] max-[1000px]:[@layer_r108]:[&_h2]:[font-size:22px] max-[1000px]:[@layer_r109]:[&_p]:[font-size:14px] max-[1000px]:[@layer_r10b]:[&_.ui-bl-badge]:[font-size:10px] max-[1000px]:[@layer_r10b]:[&_.ui-bl-badge]:[padding-inline:9px] max-[800px]:[@layer_r118]:[&_h2]:[font-size:25px] max-[800px]:[@layer_r119]:[&_p]:[font-size:15px] max-[800px]:[@layer_r11b]:[&_.ui-bl-badge]:[font-size:12px] max-[800px]:[@layer_r11c]:[padding:14px_16px] max-[650px]:[@layer_r12k]:[padding:13px_12px] max-[650px]:[@layer_r12l]:[&_.ui-bl-article-meta]:flex-wrap max-[650px]:[@layer_r12l]:[&_.ui-bl-article-meta]:[gap:8px] max-[650px]:[@layer_r12m]:[&_h2]:[font-size:23px] max-[650px]:[@layer_r12n]:[&_p]:[font-size:14px] max-[420px]:[@layer_r138]:[padding:15px_17px_17px] max-[420px]:[@layer_r139]:[&_.ui-bl-article-meta]:flex-nowrap max-[420px]:[@layer_r13a]:[&_h2]:[font-size:26px] max-[420px]:[@layer_r13a]:[&_h2]:[margin-top:3px] max-[420px]:[@layer_r13b]:[&_p]:[font-size:15px]",
  "bl-read-link":
    "[@layer_ry0]:inline-flex [@layer_ry0]:items-center [@layer_ry0]:[gap:8px] [@layer_ry0]:[margin-top:auto] [@layer_ry0]:[border:0] [@layer_ry0]:[background:none] [@layer_ry0]:[padding:0] [@layer_ry0]:[color:var(--bl-cyan)] [@layer_ry0]:font-semibold [@layer_ry0]:[font-size:15px] [@layer_ry1]:[&_svg]:[width:19px] [@layer_ry1]:[&_svg]:[height:19px] [@layer_ry2]:[&:hover]:underline max-[650px]:[@layer_r12p]:[font-size:14px] max-[420px]:[@layer_r13d]:[font-size:15px]",
  "bl-pagination":
    "[@layer_ry5]:flex [@layer_ry5]:items-center [@layer_ry5]:justify-center [@layer_ry5]:[gap:7px] [@layer_ry5]:[padding:24px_0] [@layer_ry6]:[&_button]:grid [@layer_ry6]:[&_button]:[place-items:center] [@layer_ry6]:[&_button]:[width:39px] [@layer_ry6]:[&_button]:[height:41px] [@layer_ry6]:[&_button]:[padding:0] [@layer_ry6]:[&_button]:[background:#031521] [@layer_ry6]:[&_button]:[border:1px_solid_#29465b] [@layer_ry6]:[&_button]:[border-radius:13px] [@layer_ry6]:[&_button]:[color:#eff4fc] [@layer_ry6]:[&_button]:[font-size:15px] [@layer_ry7]:[&_button:first-child]:[border-radius:50%] [@layer_ry7]:[&_button:first-child]:[height:44px] [@layer_ry7]:[&_button:first-child]:[width:44px] [@layer_ry7]:[&_button:first-child]:[margin-inline:8px] [@layer_ry8]:[&_button:last-child]:[border-radius:50%] [@layer_ry8]:[&_button:last-child]:[height:44px] [@layer_ry8]:[&_button:last-child]:[width:44px] [@layer_ry8]:[&_button:last-child]:[margin-inline:8px] [@layer_ry9]:[&_button:first-child_svg]:[transform:rotate(180deg)] [@layer_rya]:[&_svg]:[height:19px] [@layer_rya]:[&_svg]:[width:19px] [@layer_ryb]:[&_.ui-selected]:[background:var(--bl-cyan)] [@layer_ryb]:[&_.ui-selected]:[color:#023239] [@layer_ryb]:[&_.ui-selected]:[border-color:var(--bl-cyan)] [@layer_ryb]:[&_.ui-selected]:[box-shadow:0_0_12px_#00e7e82f] [@layer_ryc]:[&_button:disabled]:[opacity:.35] [@layer_ryc]:[&_button:disabled]:cursor-default max-[420px]:[@layer_r13r]:[gap:6px] max-[420px]:[@layer_r13s]:[&_button:first-child]:[margin-inline:5px] max-[420px]:[@layer_r13t]:[&_button:last-child]:[margin-inline:5px]",
  "bl-newsletter":
    "[@layer_ryd]:grid [@layer_ryd]:[grid-template-columns:1.2fr_1fr] [@layer_ryd]:[gap:20px] [@layer_ryd]:items-center [@layer_ryd]:[border:1px_solid_#0b7a8c] [@layer_ryd]:[border-radius:11px] [@layer_ryd]:[background:linear-gradient(110deg,#271b3a,#031b29)] [@layer_ryd]:[padding:22px_28px] [@layer_ryd]:[margin-bottom:13px] [@layer_rye]:[&_h2]:[font-family:'Caveat',cursive] [@layer_rye]:[&_h2]:[font-size:40px] [@layer_rye]:[&_h2]:font-bold [@layer_rye]:[&_h2]:[line-height:1.1] [@layer_rye]:[&_h2]:[background:linear-gradient(90deg,#ce91f5,#9abaf7_50%,#00e9d5)] [@layer_rye]:[&_h2]:[background-clip:text] [@layer_rye]:[&_h2]:[color:transparent] [@layer_rye]:[&_h2]:[width:fit-content] [@layer_ryf]:[&_p]:[font-size:15px] [@layer_ryf]:[&_p]:[margin-top:7px] [@layer_ryg]:[&_form]:flex [@layer_ryg]:[&_form]:[gap:15px] [@layer_ryh]:[&_input]:[min-width:0] [@layer_ryh]:[&_input]:[width:100%] [@layer_ryh]:[&_input]:[background:#020f1b] [@layer_ryh]:[&_input]:[color:white] [@layer_ryh]:[&_input]:[border:1px_solid_#243d55] [@layer_ryh]:[&_input]:[border-radius:5px] [@layer_ryh]:[&_input]:[padding:14px_16px] [@layer_ryh]:[&_input]:[font-size:12px] [@layer_ryi]:[&_form_.ui-bl-button]:[padding:13px_25px] [@layer_ryi]:[&_form_.ui-bl-button]:[font-size:13px] [@layer_ryj]:[&_small:empty]:hidden [@layer_ryk]:[&_small]:[grid-column:1/-1] [@layer_ryk]:[&_small]:[font-size:12px] [@layer_ryk]:[&_small]:[color:#a0e3e7] max-[1200px]:[@layer_rzq]:[padding:22px_25px] max-[1200px]:[@layer_rzr]:[&_form]:[gap:12px] max-[1000px]:[@layer_r10c]:[&_h2]:[font-size:36px] max-[1000px]:[@layer_r10d]:[&_p]:[font-size:13px] max-[1000px]:[@layer_r10e]:[&_form_.ui-bl-button]:[padding-inline:20px] max-[1000px]:[@layer_r10e]:[&_form_.ui-bl-button]:[font-size:12px] max-[800px]:[@layer_r11d]:[grid-template-columns:1fr] max-[800px]:[@layer_r11d]:[gap:18px] max-[800px]:[@layer_r11e]:[&_form]:[max-width:100%] max-[800px]:[@layer_r11f]:[&_p]:[font-size:14px] max-[650px]:[@layer_r12q]:[padding:22px] max-[650px]:[@layer_r12r]:[&_h2]:[font-size:36px] max-[650px]:[@layer_r12s]:[&_input]:[padding:13px] max-[650px]:[@layer_r12t]:[&_form_.ui-bl-button]:[font-size:12px] max-[650px]:[@layer_r12t]:[&_form_.ui-bl-button]:[padding-inline:18px] max-[420px]:[@layer_r13j]:[padding:20px_17px] max-[420px]:[@layer_r13k]:[&_form]:flex-col max-[420px]:[@layer_r13k]:[&_form]:[gap:10px] max-[420px]:[@layer_r13l]:[&_form_.ui-bl-button]:[padding:13px_20px]",
  "bl-footer-grid":
    "[@layer_rym]:grid [@layer_rym]:[grid-template-columns:1.55fr_.8fr_1fr_1.15fr_.7fr] [@layer_rym]:[gap:40px] [@layer_rym]:[padding:28px_0_22px] [@layer_rym]:[align-items:start] [@layer_ryr]:[&>div:first-child>p]:[font-size:13px] [@layer_ryr]:[&>div:first-child>p]:[margin-top:11px] [@layer_ryr]:[&>div:first-child>p]:whitespace-nowrap [@layer_ryv]:[&>.ui-bl-store>a]:items-center [@layer_ryv]:[&>.ui-bl-store>a]:[gap:12px] [@layer_ryv]:[&>.ui-bl-store>a]:[font-size:12px] [@layer_ryv]:[&>.ui-bl-store>a]:[margin:11px_0] [@layer_ryv]:[&>.ui-bl-store>a]:[line-height:1.4] max-[1200px]:[@layer_rzo]:[gap:30px] max-[1200px]:[@layer_rzp]:[&>div:first-child>p]:[font-size:11px] max-[1000px]:[@layer_r10f]:[gap:25px] max-[1000px]:[@layer_r10f]:[grid-template-columns:1.4fr_.75fr_1fr_1.1fr_.6fr] max-[1000px]:[@layer_r10j]:[&>.ui-bl-store>a]:[font-size:10px] max-[1000px]:[@layer_r10n]:[&>div:first-child>p]:[font-size:10px] max-[800px]:[@layer_r11g]:[grid-template-columns:1.2fr_1fr_1fr] max-[800px]:[@layer_r11g]:[gap:30px] max-[800px]:[@layer_r11h]:[&>div:first-child]:[grid-column:1/-1] max-[800px]:[@layer_r11i]:[&>.ui-bl-store]:[grid-column:1/3] max-[800px]:[@layer_r11j]:[&>div:last-child]:[grid-column:3] max-[800px]:[@layer_r11k]:[&>div:first-child>p]:[font-size:12px] max-[800px]:[@layer_r11o]:[&>.ui-bl-store>a]:[font-size:12px] max-[650px]:[@layer_r12v]:[gap:25px] max-[420px]:[@layer_r13m]:[grid-template-columns:1fr_1fr] max-[420px]:[@layer_r13n]:[&>.ui-bl-store]:[grid-column:1/-1] max-[420px]:[@layer_r13o]:[&>div:last-child]:[grid-column:1/-1]",
  "bl-store":
    "[@layer_ryu]:[&_p]:items-center [@layer_ryu]:[&_p]:[gap:12px] [@layer_ryu]:[&_p]:[font-size:12px] [@layer_ryu]:[&_p]:[margin:11px_0] [@layer_ryu]:[&_p]:[line-height:1.4] [@layer_ryw]:[&_svg]:[width:19px] [@layer_ryw]:[&_svg]:[height:19px] max-[1000px]:[@layer_r10i]:[&_p]:[font-size:10px] max-[800px]:[@layer_r11n]:[&_p]:[font-size:12px]",
  "bl-social":
    "[@layer_ryx]:flex [@layer_ryx]:[gap:20px] [@layer_ryx]:[padding-top:8px] [@layer_ryy]:[&_svg]:[width:20px] [@layer_ryy]:[&_svg]:[height:20px] [@layer_ryy]:[&_svg]:[stroke-width:1.8] max-[1000px]:[@layer_r10k]:[gap:15px] max-[1000px]:[@layer_r10l]:[&_svg]:[width:18px] max-[1000px]:[@layer_r10l]:[&_svg]:[height:18px] max-[650px]:[@layer_r12w]:[gap:17px] max-[420px]:[@layer_r13q]:[gap:22px]",
  "bl-copyright":
    "[@layer_ryz]:[border-top:1px_solid_#173047] [@layer_ryz]:flex [@layer_ryz]:justify-between [@layer_ryz]:[gap:20px] [@layer_ryz]:[color:#d0d8e6] [@layer_ryz]:[font-size:12px] [@layer_ryz]:[padding:17px_0] max-[800px]:[@layer_r11p]:[font-size:10px] max-[650px]:[@layer_r12u]:flex-col max-[650px]:[@layer_r12u]:[gap:10px]",
  "bl-empty":
    "[@layer_rz0]:text-center [@layer_rz0]:[padding:60px_15px] [@layer_rz0]:[border:1px_dashed_#2e4b65] [@layer_rz0]:[border-radius:10px] [@layer_rz1]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rz1]:[&_h2]:[font-size:30px] [@layer_rz2]:[&_p]:[margin:10px_0_20px] [@layer_rz2]:[&_p]:[color:#c6d4e6]",
  "bl-dialog":
    "[@layer_rz3]:[width:min(620px,90vw)] [@layer_rz3]:[max-height:85vh] [@layer_rz3]:overflow-auto [@layer_rz3]:[border:1px_solid_#137f92] [@layer_rz3]:[border-radius:12px] [@layer_rz3]:[background:linear-gradient(135deg,#15132c,#031b28)] [@layer_rz3]:[color:#edf2fa] [@layer_rz3]:[padding:35px] [@layer_rz3]:[font-family:'Barlow',Arial,sans-serif] [@layer_rz3]:[box-shadow:0_15px_65px_#0008] [@layer_rz5]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rz5]:[&_h2]:[font-size:34px] [@layer_rz5]:[&_h2]:[line-height:1.1] [@layer_rz5]:[&_h2]:[margin:18px_0_10px] [@layer_rz6]:[&_p]:[font-size:16px] [@layer_rz6]:[&_p]:[line-height:1.5] [@layer_rz7]:[&_.ui-bl-dialog-meta]:[color:#a5c5d7] [@layer_rz7]:[&_.ui-bl-dialog-meta]:[font-size:12px] [@layer_rz7]:[&_.ui-bl-dialog-meta]:[margin-bottom:20px] [@layer_rza]:[&_.ui-bl-preview-note]:[font-size:13px] [@layer_rza]:[&_.ui-bl-preview-note]:[color:#75d7e2] [@layer_rza]:[&_.ui-bl-preview-note]:[border-top:1px_solid_#26445a] [@layer_rza]:[&_.ui-bl-preview-note]:[margin-top:24px] [@layer_rza]:[&_.ui-bl-preview-note]:[padding-top:16px] max-[650px]:[@layer_r12x]:[padding:30px_25px] max-[650px]:[@layer_r12y]:[&_h2]:[font-size:31px] max-[420px]:[@layer_r13u]:[padding:32px_22px] max-[420px]:[@layer_r13v]:[&_p]:[font-size:14px]",
  "bl-dialog-close":
    "[@layer_rz8]:absolute [@layer_rz8]:[top:12px] [@layer_rz8]:[right:12px] [@layer_rz8]:[border:0] [@layer_rz8]:[background:none] [@layer_rz8]:[color:white] [@layer_rz8]:[padding:5px] [@layer_rz9]:[&_svg]:[width:22px] [@layer_rz9]:[&_svg]:[height:22px]",
  "bl-sr-only":
    "[@layer_rzb]:absolute [@layer_rzb]:[width:1px] [@layer_rzb]:[height:1px] [@layer_rzb]:overflow-hidden [@layer_rzb]:[clip:rect(0,0,0,0)]",
  "bl-desktop-break": "max-[650px]:[@layer_r128]:hidden",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}

// Local design fixtures. Replace with the articles API; image URLs are intentionally empty.
function Icon({ name, ...props }) {
  const paths = {
    arrow: "M5 12h14m-5-5 5 5-5 5",
    chevron: "m9 5 7 7-7 7",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    menu: "M3 6h18M3 12h18M3 18h18",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    phone: "M6 2l4 5-3 3c2 4 3 5 7 7l3-3 5 4-2 4C10 23 1 14 2 4l4-2",
    instagram:
      "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M18 6h.01",
    facebook: "M15 22V12h4l1-4h-5V5c0-2 2-2 5-2V0h-4c-4 0-6 2-6 6v2H6v4h4v10",
    music: "M9 18V3h5c0 4 3 6 7 6M9 18a4 3 0 1 1-8 0 4 3 0 0 1 8 0",
    youtube: "M3 5h18v14H3zM10 8l6 4-6 4V8",
    close: "M6 6l12 12M6 18 18 6",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name] || paths.image} />
    </svg>
  );
}
function Badge({ category }) {
  return (
    <span className={tw(`bl-badge bl-category-${category.toLowerCase()}`)}>
      {category}
    </span>
  );
}
function ArticleImage({ article, featuredImage = false }) {
  return (
    <div
      className={tw(
        `bl-article-image bl-image-${article.category.toLowerCase()}`,
      )}
    >
      {article.image ? (
        <img src={article.image} alt={article.title} loading="lazy" />
      ) : (
        <div className={tw("bl-image-placeholder")}>
          <Icon name="image" />
          <span>{cmsText("blogs", "general.text-3")}</span>
        </div>
      )}
      {featuredImage && (
        <span className={tw("bl-featured-label")}>{cmsText("blogs", "general.text-4")}</span>
      )}
    </div>
  );
}
export default function Blogs() {
  const { articles, loading: articlesLoading, error: articlesError, retry: retryArticles } = usePublishedBlogs();
  const featured = articles.find(article => article.featured) || articles[0] || { title: "", category: "", date: "", minutes: 0, excerpt: "" };
  const categories = ["All", ...new Set(articles.map(article => article.category))];
  useWebsiteContent("blogs");
  

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const searchInput = useRef(null);
  const filtered = articles.filter(
    (article) =>
      (category === "All" || article.category === category) &&
      `${article.title} ${article.excerpt} ${article.category}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * 6, currentPage * 6);
  function changePage(next) {
    setPage(next);
    document
      .getElementById("bl-articles")
      .scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <div className={tw("bl-page")}>
      <StoreHeader />
      {articlesLoading && <p role="status" className="px-[5%] text-sm">Loading articles...</p>}
      {articlesError && <p role="alert" className="px-[5%] text-sm">{articlesError} <button type="button" onClick={retryArticles} className="ml-3 text-[#57dfd8] underline">Retry</button></p>}
      <section className={tw("bl-hero")} hidden={cmsHidden("blogs", "bl-hero")}>
        <div className={tw("bl-container")}>
          <h1>{cmsText("blogs", "bl-hero.text-1")}</h1>
          <h2>{cmsText("blogs", "bl-hero.text-2")}</h2>
          <p>{cmsText("blogs", "bl-hero.text-3")}<br className={tw("bl-desktop-break")} />{cmsText("blogs", "bl-hero.text-4")}</p>
        </div>
      </section>
      <div className={tw("bl-container bl-main")}>
        <section className={tw("bl-featured")} aria-label="Featured article" hidden={!articles.length || cmsHidden("blogs", "bl-featured")}>
          <ArticleImage article={featured} featuredImage />
          <div className={tw("bl-featured-copy")}>
            <div className={tw("bl-article-meta")}>
              <Badge category={featured.category} />
              <span>
                {featured.date}
                <i>•</i>
                {featured.minutes}{cmsText("blogs", "bl-featured.text-1")}</span>
            </div>
            <h2>{featured.title}</h2>
            <p>{featured.excerpt}</p>
            <Link className={tw("bl-button")} to={blogPath(featured)}>{cmsText("blogs", "bl-featured.text-2")}<Icon name="arrow" /></Link>
          </div>
        </section>
        <section
          id="bl-articles"
          className={tw("bl-articles")}
          aria-label="Blog articles"
         hidden={cmsHidden("blogs", "bl-articles")}>
          <div className={tw("bl-toolbar")}>
            <div
              className={tw("bl-tabs")}
              role="group"
              aria-label="Filter articles by category"
            >
              {categories.map((item) => (
                <button
                  key={item}
                  className={tw(category === item ? "selected" : "")}
                  aria-pressed={category === item}
                  onClick={() => {
                    setCategory(item);
                    setPage(1);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className={tw("bl-search")}>
              <Icon name="search" />
              <input
                ref={searchInput}
                type="search"
                aria-label="Search articles"
                placeholder={cmsText("blogs", "bl-articles.text-1")}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
          <div className={tw("bl-article-grid")}>
            {visible.map((article) => (
              <article className={tw("bl-article-card")} key={article.id}>
                <ArticleImage article={article} />
                <div className={tw("bl-card-copy")}>
                  <div className={tw("bl-article-meta")}>
                    <Badge category={article.category} />
                    <span>
                      {article.date}
                      <i>•</i>
                      {article.minutes}{cmsText("blogs", "bl-articles.text-2")}</span>
                  </div>
                  <h2>{article.title}</h2>
                  <p>{article.excerpt}</p>
                  <Link className={tw("bl-read-link")} to={blogPath(article)} aria-label={`Read ${article.title}`}>{cmsText("blogs", "bl-articles.text-3")}<Icon name="arrow" /></Link>
                </div>
              </article>
            ))}
          </div>
          {!articlesLoading && !articlesError && !visible.length && (
            <div className={tw("bl-empty")}>
              <h2>{cmsText("blogs", "bl-articles.text-4")}</h2>
              <p>{cmsText("blogs", "bl-articles.text-5")}</p>
              <button
                className={tw("bl-button")}
                onClick={() => {
                  setQuery("");
                  setCategory("All");
                  setPage(1);
                }}
              >{cmsText("blogs", "bl-articles.text-6")}</button>
            </div>
          )}
          <nav className={tw("bl-pagination")} aria-label="Article pagination">
            <button
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)}
            >
              <Icon name="chevron" />
            </button>
            {Array.from({ length: totalPages }, (_, index) => (
              <button
                key={index}
                className={tw(currentPage === index + 1 ? "selected" : "")}
                aria-current={currentPage === index + 1 ? "page" : undefined}
                onClick={() => changePage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={currentPage === totalPages}
              onClick={() => changePage(currentPage + 1)}
            >
              <Icon name="chevron" />
            </button>
          </nav>
          <span className={tw("bl-sr-only")} role="status">
            {filtered.length}{cmsText("blogs", "bl-articles.text-7")}{currentPage} of {totalPages}
            .
          </span>
        </section>
        <section className={tw("bl-newsletter")} hidden={cmsHidden("blogs", "bl-newsletter")}>
          <div>
            <h2>{cmsText("blogs", "bl-newsletter.text-1")}</h2>
            <p>{cmsText("blogs", "bl-newsletter.text-2")}</p>
          </div>
          <NewsletterForm placeholder={cmsText("blogs", "bl-newsletter.text-3")} buttonText={cmsText("blogs", "bl-newsletter.text-4")} buttonClassName={tw("bl-button")} />
        </section>
      </div>

    </div>
  );
}
