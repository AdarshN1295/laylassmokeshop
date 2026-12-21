import { useWebsiteContent, cmsText, cmsImage, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import { useStoreDetails } from "../src/lib/storeDetails.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "ab-page":
    "[@layer_rg4]:[--ab-cyan:#00e9eb] [@layer_rg4]:[--ab-muted:#d3d7e3] [@layer_rg4]:[min-height:100vh] [@layer_rg4]:[background:linear-gradient(110deg,#090b19,#06101c_65%,#070b17)] [@layer_rg4]:[color:#f5f6fc] [@layer_rg4]:[font:15px/1.45_'Barlow',Arial,sans-serif] [@layer_rg4]:overflow-hidden [@layer_rg5]:[&_*]:box-border [@layer_rg6]:[&_h1]:[margin:0] [@layer_rg7]:[&_h2]:[margin:0] [@layer_rg8]:[&_h3]:[margin:0] [@layer_rg9]:[&_p]:[margin:0] [@layer_rga]:[&_a]:[color:inherit] [@layer_rga]:[&_a]:no-underline [@layer_rgb]:[&_button]:[font:inherit] [@layer_rgc]:[&_input]:[font:inherit] [@layer_rgd]:[&_button]:cursor-pointer [@layer_rge]:[&_svg]:[width:22px] [@layer_rge]:[&_svg]:[height:22px] [@layer_rge]:[&_svg]:shrink-0 [@layer_rgf]:[&_:focus-visible]:[outline:2px_solid_var(--ab-cyan)] [@layer_rgf]:[&_:focus-visible]:[outline-offset:4px] motion-reduce:[@layer_ron]:[&_*]:[transition:none] motion-reduce:[@layer_ron]:[&_*]:[scroll-behavior:auto]",
  "ab-container":
    "[@layer_rgg]:[width:min(1200px,86%)] [@layer_rgg]:[margin-inline:auto] max-[850px]:[@layer_rkp]:[width:88%] max-[700px]:[@layer_rlw]:[width:90%]",
  "ab-announcement":
    "[@layer_rgh]:flex [@layer_rgh]:items-center [@layer_rgh]:justify-center [@layer_rgh]:[gap:6px] [@layer_rgh]:[background:#060c13] [@layer_rgh]:[height:33px] [@layer_rgh]:[font-size:11px] [@layer_rgh]:[border-bottom:1px_solid_#141c27] [@layer_rgh]:relative [@layer_rgi]:[&>span]:[padding-inline:25px] [@layer_rgi]:[&>span]:[font-size:17px] [@layer_rgj]:[&_svg]:[width:17px] [@layer_rgj]:[&_svg]:[height:17px] [@layer_rgj]:[&_svg]:[color:var(--ab-cyan)] [@layer_rgk]:[&_.ui-ab-back]:absolute [@layer_rgk]:[&_.ui-ab-back]:[left:7%] [@layer_rgk]:[&_.ui-ab-back]:[font-size:18px] [@layer_rgl]:[&>div]:absolute [@layer_rgl]:[&>div]:[right:7%] [@layer_rgl]:[&>div]:flex [@layer_rgl]:[&>div]:[gap:10px] [@layer_rgl]:[&>div]:[font-size:10px] [@layer_rgl]:[&>div]:[color:#c1c5d0] max-[850px]:[@layer_rkz]:[&>div]:[right:6%] max-[850px]:[@layer_rkz]:[&>div]:[font-size:9px] max-[700px]:[@layer_rlx]:[&>div]:hidden max-[700px]:[@layer_rly]:[&>span]:[padding-inline:15px] max-[700px]:[@layer_rlz]:[&_.ui-ab-back]:hidden max-[420px]:[@layer_rnq]:[font-size:10px] max-[420px]:[@layer_rnr]:[&>span]:[padding-inline:10px]",
  "ab-header":
    "[@layer_rgm]:flex [@layer_rgm]:items-center [@layer_rgm]:justify-between [@layer_rgm]:[gap:30px] [@layer_rgm]:[height:75px] [@layer_rgm]:relative [@layer_rgm]:[z-index:3] [@layer_rgq]:[&_nav]:flex [@layer_rgq]:[&_nav]:items-center [@layer_rgq]:[&_nav]:[gap:31px] [@layer_rgq]:[&_nav]:[font-size:13px] [@layer_rgq]:[&_nav]:font-semibold [@layer_rgr]:[&_nav>a]:[padding:9px_0] [@layer_rgr]:[&_nav>a]:relative [@layer_rgt]:[&_a:hover]:[color:var(--ab-cyan)] max-[1100px]:[@layer_rk2]:[&_nav]:[gap:23px] max-[1100px]:[@layer_rk2]:[&_nav]:[font-size:12px] max-[850px]:[@layer_rkq]:[gap:20px] max-[850px]:[@layer_rkr]:[&_nav]:[gap:17px] max-[850px]:[@layer_rkr]:[&_nav]:[font-size:11px] max-[700px]:[@layer_rm0]:[height:70px] max-[700px]:[@layer_rm1]:[&_nav]:hidden max-[700px]:[@layer_rm1]:[&_nav]:absolute max-[700px]:[@layer_rm1]:[&_nav]:[top:67px] max-[700px]:[@layer_rm1]:[&_nav]:[left:0] max-[700px]:[@layer_rm1]:[&_nav]:[right:0] max-[700px]:[@layer_rm1]:[&_nav]:[background:#091728] max-[700px]:[@layer_rm1]:[&_nav]:[border:1px_solid_#29394c] max-[700px]:[@layer_rm1]:[&_nav]:[border-radius:8px] max-[700px]:[@layer_rm1]:[&_nav]:[padding:20px] max-[700px]:[@layer_rm1]:[&_nav]:flex-wrap max-[700px]:[@layer_rm1]:[&_nav]:[gap:18px] max-[700px]:[@layer_rm1]:[&_nav]:[font-size:13px] max-[700px]:[@layer_rm2]:[&_nav.ui-is-open]:flex",
  "ab-logo":
    "[@layer_rgn]:flex [@layer_rgn]:flex-col [@layer_rgn]:items-center [@layer_rgn]:[width:max-content] [@layer_rgn]:[line-height:1] [@layer_rgo]:[&>span]:[font-family:'Caveat',cursive] [@layer_rgo]:[&>span]:font-bold [@layer_rgo]:[&>span]:[font-size:27px] [@layer_rgo]:[&>span]:[color:var(--ab-cyan)] [@layer_rgo]:[&>span]:[transform:rotate(-12deg)] [@layer_rgo]:[&>span]:[height:28px] [@layer_rgp]:[&_strong]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rgp]:[&_strong]:[font-size:22px] [@layer_rgp]:[&_strong]:font-extrabold [@layer_rgp]:[&_strong]:whitespace-nowrap max-[850px]:[@layer_rkt]:[&_strong]:[font-size:19px]",
  "ab-footer":
    "[@layer_rgu]:[&_a:hover]:[color:var(--ab-cyan)] [@layer_rjl]:[background:#020b12] [@layer_rjn]:[&_.ui-ab-logo]:[margin-top:0] [@layer_rjp]:[&_h3]:[font-size:14px] [@layer_rjp]:[&_h3]:font-semibold [@layer_rjp]:[&_h3]:[margin-bottom:9px] [@layer_rjr]:[&_.ui-ab-store-details]:[gap:14px] [@layer_rjr]:[&_.ui-ab-store-details]:[margin:15px_0_0] [@layer_rjs]:[&_.ui-ab-store-details_li]:[font-size:12px] [@layer_rjs]:[&_.ui-ab-store-details_li]:[gap:10px] [@layer_rjt]:[&_.ui-ab-store-details_svg]:[width:18px] [@layer_rjt]:[&_.ui-ab-store-details_svg]:[height:18px] max-[850px]:[@layer_rls]:[&_.ui-ab-store-details_li]:[font-size:11px] max-[850px]:[@layer_rlu]:[&_h3]:[font-size:12px] max-[700px]:[@layer_rnh]:[&_.ui-ab-store-details_li]:[font-size:12px] max-[700px]:[@layer_rni]:[&_h3]:[font-size:14px] max-[700px]:[@layer_rnl]:[&_.ui-ab-logo_strong]:[font-size:22px]",
  "ab-header-actions":
    "[@layer_rgv]:flex [@layer_rgv]:items-center [@layer_rgv]:[gap:25px] [@layer_rgw]:[&_button]:[border:0] [@layer_rgw]:[&_button]:[background:none] [@layer_rgw]:[&_button]:[padding:0] [@layer_rgw]:[&_button]:[color:white] [@layer_rgw]:[&_button]:flex [@layer_rgx]:[&_svg]:[height:21px] [@layer_rgx]:[&_svg]:[width:21px] [@layer_rgy]:[&_.ui-ab-menu]:hidden max-[1100px]:[@layer_rk3]:[gap:22px] max-[850px]:[@layer_rks]:[gap:20px] max-[700px]:[@layer_rm3]:[&_.ui-ab-menu]:flex max-[420px]:[@layer_rnp]:[gap:17px]",
  "ab-cart":
    "[@layer_rgz]:relative [@layer_rh0]:[&_small]:absolute [@layer_rh0]:[&_small]:[right:-7px] [@layer_rh0]:[&_small]:[top:-6px] [@layer_rh0]:[&_small]:[background:var(--ab-cyan)] [@layer_rh0]:[&_small]:[color:#00333d] [@layer_rh0]:[&_small]:[width:14px] [@layer_rh0]:[&_small]:[height:14px] [@layer_rh0]:[&_small]:[border-radius:50%] [@layer_rh0]:[&_small]:[font-size:8px] [@layer_rh0]:[&_small]:grid [@layer_rh0]:[&_small]:[place-items:center]",
  "ab-search":
    "[@layer_rh1]:flex [@layer_rh1]:[gap:10px] [@layer_rh1]:[padding-bottom:20px] [@layer_rh2]:[&_input]:[width:100%] [@layer_rh2]:[&_input]:[min-width:0] [@layer_rh2]:[&_input]:[background:#0b1929] [@layer_rh2]:[&_input]:[color:white] [@layer_rh2]:[&_input]:[border:1px_solid_#2f4258] [@layer_rh2]:[&_input]:[border-radius:5px] [@layer_rh2]:[&_input]:[padding:10px_15px]",
  "ab-gradient-heading":
    "[@layer_rh3]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rh3]:[font-size:35px] [@layer_rh3]:[line-height:1.2] [@layer_rh3]:font-bold [@layer_rh3]:[letter-spacing:2px] [@layer_rh3]:[background:linear-gradient(100deg,#cf91fa_0%,#b3a9ff_28%,#40cde9_65%,#00ffe0_100%)] [@layer_rh3]:[background-clip:text] [@layer_rh3]:[color:transparent] [@layer_rh3]:[width:fit-content] max-[1100px]:[@layer_rka]:[font-size:32px] max-[850px]:[@layer_rl3]:[font-size:30px] max-[700px]:[@layer_rmh]:[font-size:32px] max-[420px]:[@layer_ro1]:[font-size:30px]",
  "ab-hero":
    "[@layer_rh4]:relative [@layer_rh4]:isolate [@layer_rh4]:[min-height:470px] [@layer_rh4]:[background:radial-gradient(ellipse_at_50%_50%,#20387935,transparent_60%),#030c17] [@layer_rhf]:[&_h1]:[font-family:'Barlow_Condensed',Impact,sans-serif] [@layer_rhf]:[&_h1]:[font-size:66px] [@layer_rhf]:[&_h1]:font-bold [@layer_rhf]:[&_h1]:[line-height:1.02] [@layer_rhf]:[&_h1]:[letter-spacing:-.5px] [@layer_rhf]:[&_h1]:[margin-bottom:18px] [@layer_rhg]:[&_h1>span]:[background:linear-gradient(90deg,#b572ee,#57badd_50%,#00e9c7)] [@layer_rhg]:[&_h1>span]:[background-clip:text] [@layer_rhg]:[&_h1>span]:[color:transparent] [@layer_rhn]:[&_.ui-ab-button]:[border-radius:30px] [@layer_rhn]:[&_.ui-ab-button]:[padding:9px_22px] min-[1441px]:[@layer_rjx]:[min-height:500px] min-[1441px]:[@layer_rjy]:[&_h1]:[font-size:76px] max-[1100px]:[@layer_rk4]:[&_h1]:[font-size:60px] max-[850px]:[@layer_rku]:[&_h1]:[font-size:56px] max-[850px]:[@layer_rkw]:[min-height:440px] max-[700px]:[@layer_rm5]:[&_h1]:[font-size:59px] max-[420px]:[@layer_rnt]:[&_h1]:[font-size:57px] max-[420px]:[@layer_rnu]:[min-height:440px]",
  "ab-hero-media":
    "[@layer_rh5]:absolute [@layer_rh5]:[inset:0_0_0_40%] [@layer_rh5]:[z-index:-1] [@layer_rh7]:[&_.ui-ab-media]:[height:100%] [@layer_rh7]:[&_.ui-ab-media]:[min-height:0] [@layer_rh8]:[&_.ui-ab-image-placeholder]:[left:50%] [@layer_rh8]:[&_.ui-ab-image-placeholder]:[right:5%] [@layer_rh8]:[&_.ui-ab-image-placeholder]:[color:#7797c7] [@layer_rh9]:[&_.ui-ab-handwriting]:[z-index:1] [@layer_rh9]:[&_.ui-ab-handwriting]:[right:4%] [@layer_rh9]:[&_.ui-ab-handwriting]:[top:15%] [@layer_rh9]:[&_.ui-ab-handwriting]:[font-size:42px] [@layer_rh9]:[&_.ui-ab-handwriting]:[line-height:1.05] max-[1100px]:[@layer_rko]:[&_.ui-ab-handwriting]:[font-size:37px] max-[1100px]:[@layer_rko]:[&_.ui-ab-handwriting]:[right:6%] max-[700px]:[@layer_rm8]:[left:30%] max-[700px]:[@layer_rm9]:[&_.ui-ab-handwriting]:hidden max-[700px]:[@layer_rmb]:[&_.ui-ab-image-placeholder]:[opacity:.3] max-[700px]:[@layer_rmb]:[&_.ui-ab-image-placeholder]:[left:45%] max-[700px]:[@layer_rmb]:[&_.ui-ab-image-placeholder]:[font-size:10px] max-[420px]:[@layer_rnx]:[left:0] max-[420px]:[@layer_rnx]:[opacity:.35] max-[420px]:[@layer_rny]:[&_.ui-ab-image-placeholder]:hidden",
  "ab-hero-inner":
    "[@layer_rha]:[padding:25px_0_40px] min-[1441px]:[@layer_rk0]:[padding-top:30px] max-[700px]:[@layer_rno]:[padding-bottom:32px]",
  "ab-breadcrumb":
    "[@layer_rhb]:flex [@layer_rhb]:items-center [@layer_rhb]:[gap:16px] [@layer_rhb]:[font-size:12px] [@layer_rhb]:[margin-bottom:18px] [@layer_rhb]:[color:#e1e2ec] [@layer_rhc]:[&>span:first-of-type]:[font-size:20px] [@layer_rhc]:[&>span:first-of-type]:[color:#adbdcf] min-[1441px]:[@layer_rk1]:[margin-bottom:25px] max-[420px]:[@layer_ro0]:[margin-bottom:20px]",
  "ab-hero-copy":
    "[@layer_rhd]:[width:45%] [@layer_rhd]:[max-width:490px] [@layer_rhe]:[&_.ui-ab-eyebrow]:[font-size:22px] [@layer_rhe]:[&_.ui-ab-eyebrow]:[letter-spacing:1.4px] [@layer_rhe]:[&_.ui-ab-eyebrow]:[margin-bottom:12px] [@layer_rhh]:[&>strong]:[font-size:16px] [@layer_rhh]:[&>strong]:block [@layer_rhh]:[&>strong]:[letter-spacing:.1px] [@layer_rhi]:[&_p]:[font-size:15px] [@layer_rhi]:[&_p]:[line-height:1.5] [@layer_rhi]:[&_p]:[margin:12px_0_18px] [@layer_rhi]:[&_p]:[color:var(--ab-muted)] [@layer_rhi]:[&_p]:[max-width:440px] min-[1441px]:[@layer_rjz]:[&_p]:[font-size:16px] max-[1100px]:[@layer_rk5]:[width:48%] max-[1100px]:[@layer_rk6]:[&_p]:[font-size:14px] max-[850px]:[@layer_rkv]:[&>strong]:[font-size:14px] max-[850px]:[@layer_rkx]:[width:50%] max-[850px]:[@layer_rky]:[&_p]:[font-size:13px] max-[700px]:[@layer_rm4]:[width:65%] max-[700px]:[@layer_rm4]:[max-width:430px] max-[700px]:[@layer_rm6]:[&_p]:[font-size:14px] max-[700px]:[@layer_rm7]:[&>strong]:[font-size:15px] max-[420px]:[@layer_rns]:[width:100%] max-[420px]:[@layer_rns]:[max-width:100%] max-[420px]:[@layer_rnv]:[&>strong]:[font-size:14px] max-[420px]:[@layer_rnw]:[&_p]:[max-width:340px]",
  "ab-button":
    "[@layer_rhj]:inline-flex [@layer_rhj]:items-center [@layer_rhj]:justify-center [@layer_rhj]:[gap:12px] [@layer_rhj]:[border:1px_solid_var(--ab-cyan)] [@layer_rhj]:[background:linear-gradient(100deg,#07d9ed,#00ebcb)] [@layer_rhj]:[padding:10px_22px] [@layer_rhj]:[border-radius:6px] [@layer_rhj]:[font-size:13px] [@layer_rhj]:font-semibold [@layer_rhj]:[transition:background_.2s,transform_.2s] [@layer_rhk]:[&_svg]:[width:17px] [@layer_rhk]:[&_svg]:[height:17px] [@layer_rhl]:[&:hover]:[transform:translateY(-2px)] [@layer_rhl]:[&:hover]:[box-shadow:0_0_18px_#00e9eb33] max-[850px]:[@layer_rli]:[padding:9px_18px] max-[850px]:[@layer_rli]:[font-size:12px]",
  "ab-outline": "[@layer_rhm]:[background:#03132170]",
  "ab-split":
    "[@layer_rho]:grid [@layer_rho]:[grid-template-columns:1fr_1fr] [@layer_rho]:[max-width:1440px] [@layer_rho]:[margin-inline:auto] [@layer_rho]:[scroll-margin-top:20px] max-[700px]:[@layer_rmc]:[grid-template-columns:1fr]",
  "ab-media":
    "[@layer_rhp]:relative [@layer_rhp]:[min-height:385px] [@layer_rhp]:overflow-hidden [@layer_rhp]:[background:radial-gradient(ellipse_at_45%_25%,#364d814a,transparent_60%),radial-gradient(ellipse_at_0_90%,#26506755,transparent_50%),#061120] [@layer_rhq]:[&_img]:[width:100%] [@layer_rhq]:[&_img]:[height:100%] [@layer_rhq]:[&_img]:[object-fit:cover] [@layer_rhq]:[&_img]:absolute [@layer_rhq]:[&_img]:[inset:0] max-[850px]:[@layer_rl7]:[min-height:385px] max-[700px]:[@layer_rnn]:[&_.ui-ab-handwriting]:[font-size:36px]",
  "ab-image-placeholder":
    "[@layer_rhr]:absolute [@layer_rhr]:[inset:0] [@layer_rhr]:flex [@layer_rhr]:items-center [@layer_rhr]:justify-center [@layer_rhr]:flex-col [@layer_rhr]:[gap:12px] [@layer_rhr]:[color:#7088a9] [@layer_rhs]:[&_svg]:[width:42px] [@layer_rhs]:[&_svg]:[height:42px] [@layer_rhs]:[&_svg]:[stroke-width:1] [@layer_rht]:[&>span]:[font-size:12px] [@layer_rht]:[&>span]:[letter-spacing:.5px]",
  "ab-handwriting":
    "[@layer_rhu]:absolute [@layer_rhu]:[font-family:'Caveat',cursive] [@layer_rhu]:[font-size:40px] [@layer_rhu]:font-normal [@layer_rhu]:[line-height:1.05] [@layer_rhu]:whitespace-pre-line [@layer_rhu]:[transform:rotate(-12deg)] [@layer_rhu]:[color:#c5c7d4] [@layer_rhu]:[text-shadow:0_1px_10px_#0007] [@layer_rhu]:[left:8%] [@layer_rhu]:[top:12%]",
  "ab-section-copy":
    "[@layer_rhv]:[padding:34px_clamp(25px,3.5vw,55px)_32px] [@layer_rhv]:flex [@layer_rhv]:flex-col [@layer_rhv]:justify-center [@layer_rhv]:items-start [@layer_rhy]:[&_h3]:[font-size:25px] [@layer_rhy]:[&_h3]:[line-height:1.12] [@layer_rhy]:[&_h3]:font-medium [@layer_rhy]:[&_h3]:[margin:12px_0_7px] [@layer_rhz]:[&_p]:[font-size:15px] [@layer_rhz]:[&_p]:[line-height:1.5] [@layer_rhz]:[&_p]:[color:var(--ab-muted)] [@layer_rhz]:[&_p]:[margin:12px_0_0] [@layer_rhz]:[&_p]:[max-width:550px] max-[1100px]:[@layer_rk7]:[padding:30px] max-[1100px]:[@layer_rk8]:[&_h3]:[font-size:23px] max-[1100px]:[@layer_rk9]:[&_p]:[font-size:14px] max-[850px]:[@layer_rl1]:[&_h3]:[font-size:21px] max-[850px]:[@layer_rl2]:[&_p]:[font-size:13px] max-[700px]:[@layer_rmf]:[&_h3]:[font-size:24px] max-[700px]:[@layer_rmg]:[&_p]:[font-size:15px] max-[700px]:[@layer_rmg]:[&_p]:[max-width:100%] max-[420px]:[@layer_rol]:[&_h3]:[font-size:22px] max-[420px]:[@layer_rom]:[&_p]:[font-size:14px]",
  "ab-story":
    "[@layer_rhw]:[&_.ui-ab-section-copy]:[padding-right:max(30px,calc((100vw_-_1200px)/2))] min-[1441px]:[@layer_rjv]:[&_.ui-ab-section-copy]:[padding-right:55px] max-[700px]:[@layer_rmd]:[&_.ui-ab-media]:[min-height:290px]",
  "ab-purpose":
    "[@layer_rhx]:[&_.ui-ab-section-copy]:[padding-left:max(30px,calc((100vw_-_1200px)/2))] [@layer_ri5]:[&_.ui-ab-media]:[background:radial-gradient(ellipse_at_90%_45%,#a3276055,transparent_60%),radial-gradient(ellipse_at_10%_20%,#166bb955,transparent_65%),#081322] [@layer_ri5]:[&_.ui-ab-media]:[min-height:360px] [@layer_ri6]:[&_.ui-ab-handwriting]:[left:6%] [@layer_ri6]:[&_.ui-ab-handwriting]:[top:auto] [@layer_ri6]:[&_.ui-ab-handwriting]:[bottom:12%] [@layer_ri6]:[&_.ui-ab-handwriting]:[font-size:39px] [@layer_ri7]:[&_.ui-ab-button]:[margin-top:16px] min-[1441px]:[@layer_rjw]:[&_.ui-ab-section-copy]:[padding-left:55px] max-[700px]:[@layer_rml]:[&_.ui-ab-section-copy]:[order:2] max-[700px]:[@layer_rmm]:[&_.ui-ab-media]:[order:1] max-[700px]:[@layer_rmm]:[&_.ui-ab-media]:[min-height:290px]",
  "ab-stats":
    "[@layer_ri0]:grid [@layer_ri0]:[grid-template-columns:repeat(3,1fr)] [@layer_ri0]:[gap:15px] [@layer_ri0]:[width:100%] [@layer_ri0]:[margin-top:30px] [@layer_ri1]:[&>div]:flex [@layer_ri1]:[&>div]:flex-col [@layer_ri1]:[&>div]:items-center [@layer_ri1]:[&>div]:text-center [@layer_ri2]:[&_svg]:[height:42px] [@layer_ri2]:[&_svg]:[width:42px] [@layer_ri2]:[&_svg]:[color:#00eebd] [@layer_ri2]:[&_svg]:[stroke-width:1.1] [@layer_ri2]:[&_svg]:[margin-bottom:11px] [@layer_ri3]:[&_strong]:[font-size:13px] [@layer_ri3]:[&_strong]:[line-height:1.4] [@layer_ri4]:[&_span]:[font-size:12px] [@layer_ri4]:[&_span]:[color:#d2d6e0] [@layer_ri4]:[&_span]:[line-height:1.4] max-[1100px]:[@layer_rkb]:[gap:10px] max-[1100px]:[@layer_rkc]:[&_strong]:[font-size:12px] max-[1100px]:[@layer_rkd]:[&_span]:[font-size:11px] max-[850px]:[@layer_rl4]:[margin-top:23px] max-[850px]:[@layer_rl5]:[&_svg]:[width:36px] max-[850px]:[@layer_rl5]:[&_svg]:[height:36px] max-[850px]:[@layer_rl6]:[&_span]:[font-size:10px] max-[850px]:[@layer_rl8]:[&_strong]:[font-size:11px] max-[700px]:[@layer_rmi]:[max-width:550px] max-[700px]:[@layer_rmj]:[&_strong]:[font-size:13px] max-[700px]:[@layer_rmk]:[&_span]:[font-size:12px] max-[420px]:[@layer_ro4]:[gap:8px] max-[420px]:[@layer_ro5]:[&_strong]:[font-size:11px] max-[420px]:[@layer_ro6]:[&_span]:[font-size:10px] max-[420px]:[@layer_ro7]:[&_svg]:[width:34px] max-[420px]:[@layer_ro7]:[&_svg]:[height:34px]",
  "ab-values":
    "[@layer_ri8]:[padding:35px_0_24px] [@layer_ri8]:[background:radial-gradient(ellipse_at_0_80%,#3a24664a,transparent_45%),radial-gradient(ellipse_at_100%_60%,#03425d44,transparent_50%),#060e1a] [@layer_ri8]:[border-bottom:1px_solid_#19212f] [@layer_ri8]:[scroll-margin-top:20px] [@layer_ri9]:[&>.ui-ab-container>h2]:[margin-inline:auto] [@layer_ri9]:[&>.ui-ab-container>h2]:text-center [@layer_ria]:[&>.ui-ab-container>p]:text-center [@layer_ria]:[&>.ui-ab-container>p]:[margin-top:8px] [@layer_ria]:[&>.ui-ab-container>p]:[font-size:15px] max-[700px]:[@layer_rmr]:[padding-block:30px] max-[700px]:[@layer_rms]:[&>.ui-ab-container>h2]:[font-size:29px] max-[700px]:[@layer_rms]:[&>.ui-ab-container>h2]:[letter-spacing:1.5px] max-[420px]:[@layer_ro2]:[&>.ui-ab-container>h2]:[font-size:26px] max-[420px]:[@layer_ro3]:[&>.ui-ab-container>p]:[font-size:13px]",
  "ab-value-grid":
    "[@layer_rib]:grid [@layer_rib]:[grid-template-columns:repeat(4,1fr)] [@layer_rib]:[gap:18px] [@layer_rib]:[margin-top:20px] [@layer_ric]:[&_article]:[border:1px_solid_#344052] [@layer_ric]:[&_article]:[border-radius:10px] [@layer_ric]:[&_article]:[background:#070e19a0] [@layer_ric]:[&_article]:text-center [@layer_ric]:[&_article]:[padding:20px_21px_18px] [@layer_ric]:[&_article]:flex [@layer_ric]:[&_article]:flex-col [@layer_ric]:[&_article]:items-center [@layer_rid]:[&_svg]:[width:49px] [@layer_rid]:[&_svg]:[height:49px] [@layer_rid]:[&_svg]:[color:var(--ab-cyan)] [@layer_rid]:[&_svg]:[stroke-width:1.1] [@layer_rid]:[&_svg]:[margin-bottom:14px] [@layer_rie]:[&_h3]:[font-size:15px] [@layer_rie]:[&_h3]:font-semibold [@layer_rif]:[&_p]:[font-size:13px] [@layer_rif]:[&_p]:[color:#d5d6e2] [@layer_rif]:[&_p]:[margin-top:12px] [@layer_rif]:[&_p]:[line-height:1.4] [@layer_rif]:[&_p]:[max-width:195px] max-[1100px]:[@layer_rke]:[gap:16px] max-[1100px]:[@layer_rkf]:[&_article]:[padding:20px_16px] max-[1100px]:[@layer_rkg]:[&_h3]:[font-size:13px] max-[1100px]:[@layer_rkh]:[&_p]:[font-size:12px] max-[850px]:[@layer_rl9]:[gap:15px] max-[850px]:[@layer_rla]:[&_article]:[padding:19px_14px] max-[850px]:[@layer_rlb]:[&_svg]:[width:43px] max-[850px]:[@layer_rlb]:[&_svg]:[height:43px] max-[850px]:[@layer_rlc]:[&_h3]:[font-size:12px] max-[850px]:[@layer_rld]:[&_p]:[font-size:11px] max-[700px]:[@layer_rmn]:[grid-template-columns:repeat(2,1fr)] max-[700px]:[@layer_rmn]:[gap:15px] max-[700px]:[@layer_rmo]:[&_h3]:[font-size:14px] max-[700px]:[@layer_rmp]:[&_p]:[font-size:13px] max-[700px]:[@layer_rmq]:[&_article]:[padding:22px_16px] max-[420px]:[@layer_ro8]:[&_h3]:[font-size:12px] max-[420px]:[@layer_ro9]:[&_p]:[font-size:12px]",
  "ab-store":
    "[@layer_rig]:[padding:24px_0] [@layer_rig]:[background:radial-gradient(ellipse_at_0_20%,#3022554a,transparent_60%),#07111f] [@layer_rij]:[&_h3]:[font-size:17px] [@layer_rij]:[&_h3]:[line-height:1.35] [@layer_rij]:[&_h3]:font-semibold [@layer_rio]:[&_.ui-ab-media]:[min-height:325px] [@layer_rio]:[&_.ui-ab-media]:[border-radius:12px] [@layer_rio]:[&_.ui-ab-media]:[background:radial-gradient(ellipse_at_50%_30%,#674a3145,transparent_65%),#121925] [@layer_rip]:[&_.ui-ab-handwriting]:[transform:rotate(-8deg)] [@layer_rip]:[&_.ui-ab-handwriting]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rip]:[&_.ui-ab-handwriting]:font-semibold [@layer_rip]:[&_.ui-ab-handwriting]:[line-height:1] [@layer_rip]:[&_.ui-ab-handwriting]:[font-size:30px] [@layer_rip]:[&_.ui-ab-handwriting]:[left:auto] [@layer_rip]:[&_.ui-ab-handwriting]:[right:6%] [@layer_rip]:[&_.ui-ab-handwriting]:[top:10%] [@layer_rip]:[&_.ui-ab-handwriting]:[color:#c8bfd1] max-[1100px]:[@layer_rkj]:[&_.ui-ab-media]:[min-height:320px] max-[850px]:[@layer_rle]:[&_h3]:[font-size:15px] max-[850px]:[@layer_rlh]:[&_.ui-ab-media]:[min-height:280px] max-[700px]:[@layer_rmu]:[padding:30px_0] max-[700px]:[@layer_rmw]:[&_h3]:[font-size:17px] max-[700px]:[@layer_rmy]:[&_.ui-ab-media]:[min-height:300px] max-[420px]:[@layer_roi]:[&_.ui-ab-media]:[min-height:260px] max-[420px]:[@layer_rok]:[&_.ui-ab-button]:[padding:10px_16px]",
  "ab-store-grid":
    "[@layer_rih]:grid [@layer_rih]:[grid-template-columns:.85fr_1.15fr] [@layer_rih]:[gap:35px] [@layer_rih]:items-center max-[1100px]:[@layer_rki]:[gap:25px] max-[700px]:[@layer_rmt]:[grid-template-columns:1fr] max-[700px]:[@layer_rmt]:[gap:25px]",
  "ab-store-intro":
    "[@layer_rii]:[font-size:16px] max-[850px]:[@layer_rlg]:[font-size:14px] max-[700px]:[@layer_rmv]:[font-size:15px]",
  "ab-store-details":
    "[@layer_rik]:[padding:0] [@layer_rik]:[margin:15px_0_23px] [@layer_rik]:list-none [@layer_rik]:flex [@layer_rik]:flex-col [@layer_rik]:[gap:13px] [@layer_ril]:[&_li]:flex [@layer_ril]:[&_li]:items-center [@layer_ril]:[&_li]:[gap:12px] [@layer_ril]:[&_li]:[font-size:14px] [@layer_ril]:[&_li]:[color:#dce2ec] [@layer_rim]:[&_svg]:[width:20px] [@layer_rim]:[&_svg]:[height:20px] max-[850px]:[@layer_rlf]:[&_li]:[font-size:12px] max-[700px]:[@layer_rmx]:[&_li]:[font-size:14px]",
  "ab-button-row":
    "[@layer_rin]:flex [@layer_rin]:[gap:18px] [@layer_rin]:flex-wrap max-[850px]:[@layer_rlj]:[gap:12px] max-[420px]:[@layer_roj]:[gap:12px]",
  "ab-reviews":
    "[@layer_riq]:[padding:28px_0_35px] [@layer_riq]:[background:radial-gradient(ellipse_at_0_50%,#241b3f3d,transparent_60%),#060e18]",
  "ab-review-heading":
    "[@layer_rir]:flex [@layer_rir]:justify-between [@layer_rir]:items-center [@layer_rir]:[gap:20px] [@layer_rir]:[margin-bottom:12px] [@layer_ris]:[&_p]:[margin-top:7px] [@layer_ris]:[&_p]:[font-size:16px] max-[700px]:[@layer_rn7]:[&_h2]:[font-size:28px] max-[700px]:[@layer_rn7]:[&_h2]:[letter-spacing:1px] max-[700px]:[@layer_rn8]:[&_p]:[font-size:14px] max-[420px]:[@layer_roa]:[gap:10px] max-[420px]:[@layer_rob]:[&_h2]:[font-size:25px] max-[420px]:[@layer_rob]:[&_h2]:[max-width:260px]",
  "ab-review-controls":
    "[@layer_rit]:flex [@layer_rit]:[gap:18px] [@layer_riu]:[&_button]:[width:30px] [@layer_riu]:[&_button]:[height:30px] [@layer_riu]:[&_button]:[background:#03121c] [@layer_riu]:[&_button]:[border:1px_solid_#167387] [@layer_riu]:[&_button]:[border-radius:5px] [@layer_riu]:[&_button]:[color:var(--ab-cyan)] [@layer_riu]:[&_button]:grid [@layer_riu]:[&_button]:[place-items:center] [@layer_riu]:[&_button]:[padding:3px] [@layer_riv]:[&_button:first-child_svg]:[transform:rotate(180deg)] [@layer_riw]:[&_svg]:[width:20px] [@layer_riw]:[&_svg]:[height:20px] max-[700px]:[@layer_rn6]:[gap:10px] max-[420px]:[@layer_roc]:[gap:8px] max-[420px]:[@layer_rod]:[&_button]:[width:27px] max-[420px]:[@layer_rod]:[&_button]:[height:27px]",
  "ab-review-grid":
    "[@layer_rix]:grid [@layer_rix]:[grid-template-columns:repeat(3,1fr)] [@layer_rix]:[gap:20px] [@layer_riy]:[&_article]:[padding:18px_20px_16px] [@layer_riy]:[&_article]:[border:1px_solid_#313a48] [@layer_riy]:[&_article]:[background:linear-gradient(120deg,#1a202b,#111a24)] [@layer_riy]:[&_article]:[border-radius:10px] [@layer_rj4]:[&_article>p]:[font-size:13px] [@layer_rj4]:[&_article>p]:[line-height:1.45] [@layer_rj4]:[&_article>p]:[color:#d2d6df] max-[1100px]:[@layer_rkk]:[gap:18px] max-[1100px]:[@layer_rkl]:[&_article]:[padding:16px] max-[850px]:[@layer_rlm]:[&_article]:[padding:14px] max-[850px]:[@layer_rln]:[&_article>p]:[font-size:12px] max-[700px]:[@layer_rmz]:[grid-template-columns:1fr] max-[700px]:[@layer_rn0]:[&_article]:[padding:20px] max-[700px]:[@layer_rn4]:[&_article>p]:[font-size:14px]",
  "ab-review-person":
    "[@layer_riz]:flex [@layer_riz]:items-center [@layer_riz]:[gap:16px] [@layer_riz]:[margin-bottom:12px] [@layer_rj1]:[&_strong]:[font-size:13px] [@layer_rj1]:[&_strong]:font-medium max-[850px]:[@layer_rlk]:[gap:10px] max-[700px]:[@layer_rn1]:[gap:15px] max-[700px]:[@layer_rn3]:[&_strong]:[font-size:14px]",
  "ab-avatar":
    "[@layer_rj0]:grid [@layer_rj0]:[place-items:center] [@layer_rj0]:[border-radius:50%] [@layer_rj0]:[height:43px] [@layer_rj0]:[width:43px] [@layer_rj0]:[background:linear-gradient(135deg,#d0b3a2,#4b5d76)] [@layer_rj0]:[font-size:12px] [@layer_rj0]:shrink-0 [@layer_rj0]:[color:#111d2a] [@layer_rj0]:font-bold max-[850px]:[@layer_rll]:[height:37px] max-[850px]:[@layer_rll]:[width:37px] max-[850px]:[@layer_rll]:[font-size:10px] max-[700px]:[@layer_rn2]:[height:43px] max-[700px]:[@layer_rn2]:[width:43px] max-[700px]:[@layer_rn2]:[font-size:12px]",
  "ab-verified":
    "[@layer_rj2]:inline-grid [@layer_rj2]:[place-items:center] [@layer_rj2]:[width:11px] [@layer_rj2]:[height:11px] [@layer_rj2]:[border-radius:50%] [@layer_rj2]:[background:#74c7e5] [@layer_rj2]:[color:#163647] [@layer_rj2]:[font-size:9px]",
  "ab-stars":
    "[@layer_rj3]:[color:#ffd210] [@layer_rj3]:[font-size:19px] [@layer_rj3]:[letter-spacing:1px] [@layer_rj3]:[line-height:1.3] max-[850px]:[@layer_rlo]:[font-size:17px] max-[700px]:[@layer_rn5]:[font-size:20px]",
  "ab-review-dots":
    "[@layer_rj5]:flex [@layer_rj5]:items-center [@layer_rj5]:justify-center [@layer_rj5]:[gap:15px] [@layer_rj5]:[margin-top:23px] [@layer_rj6]:[&_button]:[width:8px] [@layer_rj6]:[&_button]:[height:8px] [@layer_rj6]:[&_button]:[border:0] [@layer_rj6]:[&_button]:[background:#545e6b] [@layer_rj6]:[&_button]:[padding:0] [@layer_rj6]:[&_button]:[border-radius:50%] [@layer_rj7]:[&_button.ui-selected]:[background:white]",
  "ab-newsletter":
    "[@layer_rj8]:[padding:26px_0_28px] [@layer_rj8]:[background:radial-gradient(ellipse_at_0_35%,#35204c45,transparent_50%),linear-gradient(90deg,#100e23,#061321_70%,#0d0f21)] [@layer_rja]:[&_h2]:[font-size:28px] [@layer_rja]:[&_h2]:[letter-spacing:1px] [@layer_rjb]:[&_p]:[font-size:13px] [@layer_rjb]:[&_p]:[color:#e0ddea] [@layer_rjb]:[&_p]:[margin:7px_0_18px] [@layer_rjc]:[&_form]:flex [@layer_rjc]:[&_form]:[max-width:580px] [@layer_rjd]:[&_input]:[width:100%] [@layer_rjd]:[&_input]:[min-width:0] [@layer_rjd]:[&_input]:[background:#050d16] [@layer_rjd]:[&_input]:[border:1px_solid_#243348] [@layer_rjd]:[&_input]:[color:white] [@layer_rjd]:[&_input]:[border-radius:6px_0_0_6px] [@layer_rjd]:[&_input]:[padding:12px_15px] [@layer_rjd]:[&_input]:[font-size:12px] [@layer_rje]:[&_form_button]:[background:var(--ab-cyan)] [@layer_rje]:[&_form_button]:[border:0] [@layer_rje]:[&_form_button]:[border-radius:6px] [@layer_rje]:[&_form_button]:[color:#032432] [@layer_rje]:[&_form_button]:[font-size:12px] [@layer_rje]:[&_form_button]:font-bold [@layer_rje]:[&_form_button]:whitespace-nowrap [@layer_rje]:[&_form_button]:[padding:12px_30px] [@layer_rjf]:[&_small]:block [@layer_rjf]:[&_small]:[color:#8edbe5] [@layer_rjf]:[&_small]:[font-size:11px] [@layer_rjf]:[&_small]:[margin-top:7px] max-[700px]:[@layer_rna]:[&_form]:[max-width:100%] max-[700px]:[@layer_rnb]:[padding-block:28px] max-[420px]:[@layer_roe]:[&_h2]:[font-size:27px] max-[420px]:[@layer_rof]:[&_form_button]:[padding-inline:17px] max-[420px]:[@layer_rof]:[&_form_button]:[font-size:11px] max-[420px]:[@layer_rog]:[&_input]:[padding-inline:12px]",
  "ab-newsletter-grid":
    "[@layer_rj9]:grid [@layer_rj9]:[grid-template-columns:1.7fr_.65fr] [@layer_rj9]:[gap:150px] [@layer_rj9]:items-center max-[1100px]:[@layer_rkm]:[gap:110px] max-[850px]:[@layer_rlp]:[gap:100px] max-[700px]:[@layer_rn9]:[grid-template-columns:1fr] max-[700px]:[@layer_rn9]:[gap:30px]",
  "ab-follow":
    "[@layer_rjg]:[&_h3]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rjg]:[&_h3]:font-semibold [@layer_rjg]:[&_h3]:[font-size:19px] [@layer_rjg]:[&_h3]:[letter-spacing:1px] [@layer_rjh]:[&_p]:[line-height:1.5] [@layer_rjh]:[&_p]:[font-size:13px] [@layer_rjh]:[&_p]:[margin-bottom:18px] max-[700px]:[@layer_rnc]:[&_p]:[margin:8px_0_15px] max-[700px]:[@layer_rnd]:[&_br]:hidden",
  "ab-social":
    "[@layer_rji]:flex [@layer_rji]:[gap:28px] [@layer_rji]:items-center [@layer_rjj]:[&_svg]:[width:19px] [@layer_rjj]:[&_svg]:[height:19px] [@layer_rjj]:[&_svg]:[stroke-width:1.8] [@layer_rjk]:[&_a:hover]:[color:var(--ab-cyan)] max-[850px]:[@layer_rlq]:[gap:23px]",
  "ab-footer-grid":
    "[@layer_rjm]:grid [@layer_rjm]:[grid-template-columns:1.15fr_1fr_.8fr_1fr_1.4fr] [@layer_rjm]:[gap:40px] [@layer_rjm]:[padding:30px_0_26px] [@layer_rjo]:[&>div:first-child>p]:[font-size:12px] [@layer_rjo]:[&>div:first-child>p]:[margin-top:10px] [@layer_rjo]:[&>div:first-child>p]:[color:#d7dce4] [@layer_rjq]:[&>div>a]:block [@layer_rjq]:[&>div>a]:[font-size:12px] [@layer_rjq]:[&>div>a]:[line-height:1.5] [@layer_rjq]:[&>div>a]:[color:#c8d1df] max-[1100px]:[@layer_rkn]:[gap:25px] max-[850px]:[@layer_rlr]:[gap:25px] max-[850px]:[@layer_rlr]:[grid-template-columns:1fr_.8fr_.8fr_.9fr_1.3fr] max-[850px]:[@layer_rlt]:[&>div>a]:[font-size:11px] max-[850px]:[@layer_rlv]:[&>div:first-child>p]:[font-size:10px] max-[700px]:[@layer_rne]:[grid-template-columns:repeat(3,1fr)] max-[700px]:[@layer_rne]:[gap:25px] max-[700px]:[@layer_rnf]:[&>div:first-child]:[grid-column:1/-1] max-[700px]:[@layer_rng]:[&>.ui-ab-footer-store]:[grid-column:1/-1] max-[700px]:[@layer_rnj]:[&>div>a]:[font-size:12px] max-[700px]:[@layer_rnk]:[&>div:first-child>p]:[font-size:12px] max-[420px]:[@layer_roh]:[gap:25px_15px]",
  "ab-copyright":
    "[@layer_rju]:[font-size:10px] [@layer_rju]:[color:#c3cedc] [@layer_rju]:[border-top:1px_solid_#17212e] [@layer_rju]:[padding:18px_0]",
  "ab-footer-store":
    "max-[700px]:[@layer_rnm]:[&_.ui-ab-store-details]:[gap:12px]",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}

// Set image URLs here when the content API is connected.


function Icon({ name, ...props }) {
  const paths = {
    arrow: "M5 12h14m-5-5 5 5-5 5",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    menu: "M3 6h18M3 12h18M3 18h18",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    people:
      "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3h14M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-4a4 4 0 0 1 0 8m2 3a4 4 0 0 1 3 4v3",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    store:
      "M3 10v12h18V10M2 3h20l1 7H1l1-7m5 0-1 7m6-7v7m5-7 1 7M9 22v-7h6v7M4 10c0 3 4 3 4 0m0 0c0 3 4 3 4 0m0 0c0 3 4 3 4 0m0 0c0 3 4 3 4 0",
    gem: "M2 8l5-6h10l5 6-10 14L2 8m0 0h20M7 2l-1 6 6 14 6-14-1-6M6 8l6-6 6 6",
    badge:
      "M12 2l3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1 3-2m-5 10 3 3 7-7",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    phone: "M6 2l4 5-3 3c2 4 3 5 7 7l3-3 5 4-2 4C10 23 1 14 2 4l4-2",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    instagram:
      "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M18 6h.01",
    youtube: "M3 5h18v14H3zM10 8l6 4-6 4V8",
    music: "M9 18V3h5c0 4 3 6 7 6M9 18a4 3 0 1 1-8 0 4 3 0 0 1 8 0",
    facebook: "M15 22V12h4l1-4h-5V5c0-2 2-2 5-2V0h-4c-4 0-6 2-6 6v2H6v4h4v10",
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
function Button({ children, href, to, icon = "arrow", outline = false }) {
  const content = (
    <>
      {children}
      <Icon name={icon} />
    </>
  );
  const className = `ab-button ${outline ? "ab-outline" : ""}`;
  return to ? (
    <Link to={to} className={tw(className)}>
      {content}
    </Link>
  ) : (
    <a href={href} className={tw(className)}>
      {content}
    </a>
  );
}
function Media({ kind, script, label }) {
  const images = cmsList("about", "images");
  return (
    <div className={tw(`ab-media ab-media-${kind}`)}>
      {images[kind] ? (
        <img src={images[kind]} alt={label} loading="lazy" />
      ) : (
        <div className={tw("ab-image-placeholder")}>
          <Icon name="image" />
          <span>{label}</span>
        </div>
      )}
      {script && <span className={tw("ab-handwriting")}>{script}</span>}
    </div>
  );
}
export default function About() {
  const { storeDetails, directionsUrl } = useStoreDetails();
  useWebsiteContent("about");


  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <div className={tw("ab-page")}>
      <StoreHeader onSearch={() => setSearchOpen(!searchOpen)} />
      {searchOpen && (
        <form className={tw("ab-search ab-container")} action="/collections">
          <input
            name="search"
            type="search"
            aria-label="Search products"
            placeholder={cmsText("about", "general.text-1")}
            required
          />
          <button className={tw("ab-button")}>{cmsText("about", "general.text-2")}<Icon name="search" />
          </button>
        </form>
      )}
      <section
        className={tw("ab-hero")}
        style={{ backgroundImage: `linear-gradient(90deg, rgba(3,12,23,0.92) 0%, rgba(3,12,23,0.65) 42%, rgba(3,12,23,0.15) 100%), url(${cmsImage("about", "ab-hero.image-11")})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}
       hidden={cmsHidden("about", "ab-hero")}>
        <div className={tw("ab-container ab-hero-inner")}>
          <div className={tw("ab-breadcrumb")}>
            <Link to={cmsText("about", "ab-hero.url-1")}>{cmsText("about", "ab-hero.text-2")}</Link>
            <span>›</span>
            <span>{cmsText("about", "ab-hero.text-3")}</span>
          </div>
          <div className={tw("ab-hero-copy")}>
            <div className={tw("ab-gradient-heading ab-eyebrow")}>{cmsText("about", "ab-hero.text-4")}</div>
            <h1>{cmsText("about", "ab-hero.text-5")}<br />
              <span>{cmsText("about", "ab-hero.text-6")}</span>
            </h1>
            <strong>{cmsText("about", "ab-hero.text-7")}</strong>
            <p>{cmsText("about", "ab-hero.textarea-8")}</p>
            <Button href={cmsText("about", "ab-hero.url-9")} icon="arrow">{cmsText("about", "ab-hero.text-10")}</Button>
          </div>
        </div>
      </section>
      <section className={tw("ab-story ab-split")} id="ab-story" hidden={cmsHidden("about", "ab-story")}>
        <Media
          kind="story"
          label="Layla's Smoke Shop story"
        />
        <div className={tw("ab-section-copy")}>
          <h2 className={tw("ab-gradient-heading")}>{cmsText("about", "ab-story.text-1")}</h2>
          <h3>{cmsText("about", "ab-story.text-2")}<br />{cmsText("about", "ab-story.text-3")}</h3>
          <p>{cmsText("about", "ab-story.textarea-4")}</p>
          <p>{cmsText("about", "ab-story.textarea-5")}</p>
          <div className={tw("ab-stats")}>
            {cmsList("about", "ab-story-items-2").map(([icon, title, text]) => (
              <div key={title}>
                <Icon name={icon} />
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={tw("ab-purpose ab-split")} hidden={cmsHidden("about", "ab-purpose")}>
        <div className={tw("ab-section-copy")}>
          <h2 className={tw("ab-gradient-heading")}>{cmsText("about", "ab-purpose.text-1")}</h2>
          <h3>{cmsText("about", "ab-purpose.text-2")}<br />{cmsText("about", "ab-purpose.text-3")}</h3>
          <p>{cmsText("about", "ab-purpose.textarea-4")}</p>
          <p>{cmsText("about", "ab-purpose.textarea-5")}</p>
          <Button href={cmsText("about", "ab-purpose.url-6")} outline>{cmsText("about", "ab-purpose.text-7")}</Button>
        </div>
        <Media
          kind="purpose"
          label="Layla's Smoke Shop community and purpose"
        />
      </section>
      <section className={tw("ab-values")} id="ab-values" hidden={cmsHidden("about", "ab-values")}>
        <div className={tw("ab-container")}>
          <h2 className={tw("ab-gradient-heading")}>{cmsText("about", "ab-values.text-1")}</h2>
          <p>{cmsText("about", "ab-values.text-2")}</p>
          <div className={tw("ab-value-grid")}>
            {cmsList("about", "ab-values-items-3").map(([icon, title, text]) => (
              <article key={title}>
                <Icon name={icon} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className={tw("ab-store")} id="ab-store" hidden={cmsHidden("about", "ab-store")}>
        <div className={tw("ab-container ab-store-grid")}>
          <div>
            <h2 className={tw("ab-gradient-heading")}>{cmsText("about", "ab-store.text-1")}</h2>
            <p className={tw("ab-store-intro")}>{cmsText("about", "ab-store.text-2")}</p>
            <h3>{cmsText("about", "ab-store.text-3")}<br />{cmsText("about", "ab-store.text-4")}</h3>
            <ul className={tw("ab-store-details")}>
              <li>
                <Icon name="pin" />
                <span>{storeDetails.address}</span>
              </li>
              <li>
                <Icon name="clock" />
                <span>{storeDetails.hours}</span>
              </li>
              <li>
                <Icon name="phone" />
                {storeDetails.phone ? <a href={`tel:${storeDetails.phone.replace(/[^+0-9]/g, "")}`}>{storeDetails.phone}</a> : <Link to={cmsText("about", "ab-store.url-6")}>{cmsText("about", "ab-store.text-7")}</Link>}
              </li>
            </ul>
            <div className={tw("ab-button-row")}>
              <Button
                href={directionsUrl}
                icon="pin"
              >{cmsText("about", "ab-store.text-8")}</Button>
              <Button to={cmsText("about", "ab-store.url-9")} icon="cart" outline>{cmsText("about", "ab-store.text-10")}</Button>
            </div>
          </div>
          <Media
            kind="store"
            label="Store interior image"
          />
        </div>
      </section>
    </div>
  );
}
