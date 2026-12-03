import { submitContactQuery } from "../src/lib/contact.js";
import { useWebsiteContent, cmsText, cmsImage, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import { useStoreDetails } from "../src/lib/storeDetails.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "ct-page":
    "[@layer_roo]:[--ct-cyan:#00e9e7] [@layer_roo]:[min-height:100vh] [@layer_roo]:[background:radial-gradient(ellipse_at_0_80%,#24204745,transparent_60%),linear-gradient(110deg,#0a1020,#041522)] [@layer_roo]:[color:#f3f4f9] [@layer_roo]:[font:14px/1.45_'Barlow',Arial,sans-serif] [@layer_roo]:overflow-hidden [@layer_rop]:[&_*]:box-border [@layer_roq]:[&_h1]:[margin:0] [@layer_ror]:[&_h2]:[margin:0] [@layer_ros]:[&_h3]:[margin:0] [@layer_rot]:[&_p]:[margin:0] [@layer_rou]:[&_a]:[color:inherit] [@layer_rou]:[&_a]:no-underline [@layer_rov]:[&_input]:[font:inherit] [@layer_row]:[&_select]:[font:inherit] [@layer_rox]:[&_textarea]:[font:inherit] [@layer_roy]:[&_button]:[font:inherit] [@layer_roz]:[&_button]:cursor-pointer [@layer_rp0]:[&_svg]:[width:22px] [@layer_rp0]:[&_svg]:[height:22px] [@layer_rp0]:[&_svg]:shrink-0 [@layer_rp1]:[&_:focus-visible]:[outline:2px_solid_var(--ct-cyan)] [@layer_rp1]:[&_:focus-visible]:[outline-offset:3px] motion-reduce:[@layer_rvm]:[&_*]:[scroll-behavior:auto]",
  "ct-container":
    "[@layer_rp2]:[width:min(1180px,91%)] [@layer_rp2]:[margin-inline:auto] min-[1450px]:[@layer_rrm]:[width:min(1260px,88%)] max-[420px]:[@layer_rus]:[width:92%]",
  "ct-announcement":
    "[@layer_rp3]:[height:30px] [@layer_rp3]:flex [@layer_rp3]:items-center [@layer_rp3]:justify-center [@layer_rp3]:[gap:6px] [@layer_rp3]:[background:#02111b] [@layer_rp3]:[font-size:10px] [@layer_rp3]:[color:#d3e8ee] [@layer_rp3]:relative [@layer_rp4]:[&>svg]:[color:var(--ct-cyan)] [@layer_rp4]:[&>svg]:[width:15px] [@layer_rp4]:[&>svg]:[height:15px] [@layer_rp5]:[&>div]:absolute [@layer_rp5]:[&>div]:[right:4.5%] [@layer_rp5]:[&>div]:flex [@layer_rp5]:[&>div]:[gap:8px] [@layer_rp5]:[&>div]:[font-size:9px] max-[650px]:[@layer_rtf]:[&>div]:hidden",
  "ct-header":
    "[@layer_rp6]:flex [@layer_rp6]:items-center [@layer_rp6]:justify-between [@layer_rp6]:[gap:30px] [@layer_rp6]:[height:70px] [@layer_rp6]:relative [@layer_rp6]:[z-index:3] [@layer_rpa]:[&_nav]:flex [@layer_rpa]:[&_nav]:[gap:30px] [@layer_rpa]:[&_nav]:items-center [@layer_rpa]:[&_nav]:[font-size:12px] [@layer_rpa]:[&_nav]:font-medium [@layer_rpb]:[&_nav>a]:[padding-block:8px] [@layer_rpb]:[&_nav>a]:relative [@layer_rpd]:[&_nav>a:hover]:[color:var(--ct-cyan)] max-[1000px]:[@layer_rrv]:[&_nav]:[gap:23px] max-[1000px]:[@layer_rrv]:[&_nav]:[font-size:11px] max-[780px]:[@layer_rsg]:[&_nav]:[gap:17px] max-[780px]:[@layer_rsg]:[&_nav]:[font-size:10px] max-[780px]:[@layer_rsi]:[gap:18px] max-[650px]:[@layer_rtg]:[height:66px] max-[650px]:[@layer_rth]:[&_nav]:hidden max-[650px]:[@layer_rth]:[&_nav]:absolute max-[650px]:[@layer_rth]:[&_nav]:[left:0] max-[650px]:[@layer_rth]:[&_nav]:[right:0] max-[650px]:[@layer_rth]:[&_nav]:[top:63px] max-[650px]:[@layer_rth]:[&_nav]:[border:1px_solid_#2a3a53] max-[650px]:[@layer_rth]:[&_nav]:[background:#081728] max-[650px]:[@layer_rth]:[&_nav]:[border-radius:8px] max-[650px]:[@layer_rth]:[&_nav]:[padding:20px] max-[650px]:[@layer_rth]:[&_nav]:flex-wrap max-[650px]:[@layer_rth]:[&_nav]:[gap:20px] max-[650px]:[@layer_rth]:[&_nav]:[font-size:13px] max-[650px]:[@layer_rti]:[&_nav.ui-is-open]:flex",
  "ct-logo":
    "[@layer_rp7]:flex [@layer_rp7]:flex-col [@layer_rp7]:items-center [@layer_rp7]:[line-height:1] [@layer_rp7]:[width:max-content] [@layer_rp8]:[&>span]:[font-size:35px] [@layer_rp8]:[&>span]:[line-height:.85] [@layer_rp8]:[&>span]:[color:var(--ct-cyan)] [@layer_rp8]:[&>span]:[height:30px] [@layer_rp9]:[&_strong]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rp9]:[&_strong]:[font-size:18px] [@layer_rp9]:[&_strong]:font-bold [@layer_rp9]:[&_strong]:whitespace-nowrap max-[780px]:[@layer_rsj]:[&_strong]:[font-size:16px] max-[650px]:[@layer_rtl]:[&_strong]:[font-size:18px]",
  "ct-header-actions":
    "[@layer_rpe]:flex [@layer_rpe]:[gap:24px] [@layer_rpe]:items-center [@layer_rpf]:[&_svg]:[width:20px] [@layer_rpf]:[&_svg]:[height:20px] max-[1000px]:[@layer_rrw]:[gap:21px] max-[780px]:[@layer_rsh]:[gap:18px] max-[650px]:[@layer_rtk]:[gap:22px] max-[420px]:[@layer_rut]:[gap:19px]",
  "ct-cart":
    "[@layer_rpg]:relative [@layer_rph]:[&_small]:absolute [@layer_rph]:[&_small]:[right:-6px] [@layer_rph]:[&_small]:[top:-5px] [@layer_rph]:[&_small]:[background:var(--ct-cyan)] [@layer_rph]:[&_small]:[color:#083039] [@layer_rph]:[&_small]:grid [@layer_rph]:[&_small]:[place-items:center] [@layer_rph]:[&_small]:[width:13px] [@layer_rph]:[&_small]:[height:13px] [@layer_rph]:[&_small]:[border-radius:50%] [@layer_rph]:[&_small]:[font-size:8px]",
  "ct-menu":
    "[@layer_rpi]:hidden [@layer_rpi]:[border:0] [@layer_rpi]:[background:transparent] [@layer_rpi]:[color:white] [@layer_rpi]:[padding:0] max-[650px]:[@layer_rtj]:flex",
  "ct-hero":
    "[@layer_rpj]:relative [@layer_rpj]:isolate [@layer_rpj]:[background:#020b17] [@layer_rpj]:[min-height:380px] [@layer_rpj]:overflow-hidden [@layer_rpu]:[&_h1]:[font-family:'Barlow_Condensed',Impact,sans-serif] [@layer_rpu]:[&_h1]:[font-size:65px] [@layer_rpu]:[&_h1]:font-bold [@layer_rpu]:[&_h1]:[line-height:1.05] [@layer_rpu]:[&_h1]:[letter-spacing:-1px] [@layer_rpu]:[&_h1]:[background:linear-gradient(100deg,#bd74e9,#74a1ec_42%,#00eccc_90%)] [@layer_rpu]:[&_h1]:[background-clip:text] [@layer_rpu]:[&_h1]:[color:transparent] [@layer_rpu]:[&_h1]:[width:max-content] [@layer_rpv]:[&_h2]:[font-size:23px] [@layer_rpv]:[&_h2]:font-semibold [@layer_rpv]:[&_h2]:[line-height:1.3] [@layer_rpv]:[&_h2]:[margin-top:4px] min-[1450px]:[@layer_rrn]:[min-height:415px] min-[1450px]:[@layer_rro]:[&_h1]:[font-size:76px] min-[1450px]:[@layer_rrq]:[&_h2]:[font-size:25px] max-[1000px]:[@layer_rrx]:[&_h1]:[font-size:59px] max-[1000px]:[@layer_rry]:[&_h2]:[font-size:21px] max-[780px]:[@layer_rsl]:[&_h1]:[font-size:54px] max-[780px]:[@layer_rsm]:[&_h2]:[font-size:20px] max-[780px]:[@layer_rss]:[min-height:345px] max-[650px]:[@layer_rtn]:[&_h1]:[font-size:59px] max-[650px]:[@layer_rto]:[&_h2]:[font-size:22px] max-[650px]:[@layer_rty]:[min-height:375px] max-[420px]:[@layer_ruy]:[&_h1]:[font-size:59px] max-[420px]:[@layer_rv5]:[min-height:370px]",
  "ct-hero-art":
    "[@layer_rpk]:absolute [@layer_rpk]:[z-index:-1] [@layer_rpk]:[inset:0_0_0_38%] [@layer_rpk]:[background:radial-gradient(ellipse_at_55%_65%,#b62b7330,transparent_50%),radial-gradient(ellipse_at_50%_0,#234c924a,transparent_65%),#061529] [@layer_rpm]:[&_img]:[width:100%] [@layer_rpm]:[&_img]:[height:100%] [@layer_rpm]:[&_img]:[object-fit:cover] max-[650px]:[@layer_rtq]:[left:28%] max-[420px]:[@layer_ruv]:[left:0] max-[420px]:[@layer_ruv]:[opacity:.35]",
  "ct-image-placeholder":
    "[@layer_rpn]:absolute [@layer_rpn]:[inset:0] [@layer_rpn]:flex [@layer_rpn]:flex-col [@layer_rpn]:items-center [@layer_rpn]:justify-center [@layer_rpn]:[gap:12px] [@layer_rpn]:[color:#7392b4] [@layer_rpo]:[&_svg]:[width:40px] [@layer_rpo]:[&_svg]:[height:40px] [@layer_rpo]:[&_svg]:[stroke-width:1] [@layer_rpp]:[&>span]:[font-size:12px] [@layer_rpp]:[&>span]:[letter-spacing:.6px] max-[650px]:[@layer_rts]:[opacity:.35] max-[650px]:[@layer_rts]:[left:25%] max-[420px]:[@layer_ruw]:hidden",
  "ct-handwriting":
    "[@layer_rpq]:absolute [@layer_rpq]:[z-index:1] [@layer_rpq]:[right:7%] [@layer_rpq]:[top:12%] [@layer_rpq]:[font-family:'Caveat',cursive] [@layer_rpq]:[font-size:36px] [@layer_rpq]:[line-height:1.05] [@layer_rpq]:[color:#b4afcf] [@layer_rpq]:[transform:rotate(-13deg)] [@layer_rpq]:[text-shadow:0_1px_12px_#000] max-[780px]:[@layer_rst]:[font-size:31px] max-[780px]:[@layer_rst]:[right:5%] max-[650px]:[@layer_rtt]:hidden",
  "ct-hero-inner":
    "[@layer_rpr]:[padding:28px_0_36px] min-[1450px]:[@layer_rrp]:[padding-top:36px] max-[420px]:[@layer_rux]:[padding:24px_0_30px]",
  "ct-breadcrumb":
    "[@layer_rps]:flex [@layer_rps]:items-center [@layer_rps]:[gap:8px] [@layer_rps]:[color:#b7c7d8] [@layer_rps]:[font-size:11px] [@layer_rps]:[margin-bottom:12px]",
  "ct-hero-copy":
    "[@layer_rpt]:[width:46%] [@layer_rpt]:[max-width:505px] [@layer_rpw]:[&>p]:[font-size:14px] [@layer_rpw]:[&>p]:[color:#e4e2ef] [@layer_rpw]:[&>p]:[line-height:1.5] [@layer_rpw]:[&>p]:[margin-top:13px] [@layer_rpw]:[&>p]:[max-width:440px] min-[1450px]:[@layer_rrr]:[&>p]:[font-size:15px] min-[1450px]:[@layer_rrs]:[max-width:550px] max-[1000px]:[@layer_rrz]:[&>p]:[font-size:13px] max-[780px]:[@layer_rsk]:[width:52%] max-[780px]:[@layer_rsn]:[&>p]:[font-size:12px] max-[650px]:[@layer_rtm]:[width:68%] max-[650px]:[@layer_rtm]:[max-width:390px] max-[650px]:[@layer_rtp]:[&>p]:[font-size:13px] max-[420px]:[@layer_ruu]:[width:100%] max-[420px]:[@layer_ruu]:[max-width:100%] max-[420px]:[@layer_ruz]:[&>p]:[max-width:335px] max-[420px]:[@layer_ruz]:[&>p]:[font-size:13px]",
  "ct-promises":
    "[@layer_rpx]:flex [@layer_rpx]:items-center [@layer_rpx]:[gap:28px] [@layer_rpx]:[margin-top:28px] [@layer_rpy]:[&>div]:flex [@layer_rpy]:[&>div]:items-center [@layer_rpy]:[&>div]:[gap:9px] [@layer_rpz]:[&_svg]:[width:31px] [@layer_rpz]:[&_svg]:[height:31px] [@layer_rpz]:[&_svg]:[color:var(--ct-cyan)] [@layer_rpz]:[&_svg]:[stroke-width:1.2] [@layer_rq0]:[&_strong]:block [@layer_rq0]:[&_strong]:whitespace-nowrap [@layer_rq0]:[&_strong]:[font-size:10px] [@layer_rq0]:[&_strong]:[line-height:1.5] [@layer_rq0]:[&_strong]:font-medium [@layer_rq1]:[&_small]:block [@layer_rq1]:[&_small]:whitespace-nowrap [@layer_rq1]:[&_small]:[font-size:10px] [@layer_rq1]:[&_small]:[line-height:1.5] [@layer_rq1]:[&_small]:font-medium [@layer_rq2]:[&_small]:[font-size:9px] [@layer_rq2]:[&_small]:[color:#cdd6e4] min-[1450px]:[@layer_rru]:[gap:35px] max-[1000px]:[@layer_rs0]:[gap:20px] max-[1000px]:[@layer_rs1]:[&_svg]:[height:27px] max-[1000px]:[@layer_rs1]:[&_svg]:[width:27px] max-[1000px]:[@layer_rs2]:[&>div]:[gap:7px] max-[1000px]:[@layer_rs3]:[&_strong]:[font-size:9px] max-[1000px]:[@layer_rs4]:[&_small]:[font-size:8px] max-[780px]:[@layer_rso]:[gap:17px] max-[780px]:[@layer_rsp]:[&_svg]:[height:24px] max-[780px]:[@layer_rsp]:[&_svg]:[width:24px] max-[780px]:[@layer_rsq]:[&_strong]:[font-size:8px] max-[780px]:[@layer_rsr]:[&_small]:[font-size:7px] max-[650px]:[@layer_rtu]:[gap:20px] max-[650px]:[@layer_rtu]:[max-width:360px] max-[650px]:[@layer_rtv]:[&_strong]:[font-size:9px] max-[650px]:[@layer_rtw]:[&_small]:[font-size:8px] max-[650px]:[@layer_rtx]:[&_svg]:[height:27px] max-[650px]:[@layer_rtx]:[&_svg]:[width:27px] max-[420px]:[@layer_rv0]:[gap:19px] max-[420px]:[@layer_rv1]:[&_strong]:[font-size:9px] max-[420px]:[@layer_rv2]:[&_small]:[font-size:8px] max-[420px]:[@layer_rv3]:[&>div]:[gap:6px] max-[420px]:[@layer_rv4]:[&_svg]:[height:25px] max-[420px]:[@layer_rv4]:[&_svg]:[width:25px]",
  "ct-content":
    "[@layer_rq3]:grid [@layer_rq3]:[grid-template-columns:1.65fr_1fr] [@layer_rq3]:[gap:30px] [@layer_rq3]:[align-items:start] [@layer_rq3]:[padding-block:25px_35px] min-[1450px]:[@layer_rrt]:[padding-top:30px] min-[1450px]:[@layer_rrt]:[gap:40px] max-[1000px]:[@layer_rs5]:[gap:25px] max-[780px]:[@layer_rsu]:[grid-template-columns:1.6fr_1fr] max-[780px]:[@layer_rsu]:[gap:22px] max-[650px]:[@layer_rtz]:[grid-template-columns:1fr] max-[650px]:[@layer_rtz]:[gap:28px] max-[650px]:[@layer_rtz]:[padding-block:25px_35px]",
  "ct-message-panel":
    "[@layer_rq4]:[padding:24px_27px_25px] [@layer_rq4]:[background:linear-gradient(125deg,#161b32cf,#071625)] [@layer_rq4]:[border:1px_solid_#222d46] [@layer_rq4]:[border-radius:12px] [@layer_rq4]:[box-shadow:0_5px_25px_#0002] max-[1000px]:[@layer_rs6]:[padding:22px] max-[780px]:[@layer_rsv]:[padding:20px_18px] max-[650px]:[@layer_ru0]:[padding:23px] max-[420px]:[@layer_rv6]:[padding:22px_16px]",
  "ct-gradient":
    "[@layer_rq5]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rq5]:font-semibold [@layer_rq5]:[font-size:28px] [@layer_rq5]:[line-height:1.2] [@layer_rq5]:[letter-spacing:.6px] [@layer_rq5]:[background:linear-gradient(90deg,#bf8be8,#67bce7_60%,#00f5d1)] [@layer_rq5]:[background-clip:text] [@layer_rq5]:[color:transparent] [@layer_rq5]:[width:max-content] [@layer_rq5]:[max-width:100%] max-[1000px]:[@layer_rse]:[font-size:26px] max-[650px]:[@layer_ru1]:[font-size:30px] max-[420px]:[@layer_rv8]:[font-size:28px]",
  "ct-subtitle":
    "[@layer_rq6]:[font-size:11px] [@layer_rq6]:[color:#d5dce7] [@layer_rq6]:[line-height:1.5] max-[1000px]:[@layer_rsd]:[font-size:10px] max-[650px]:[@layer_ru2]:[font-size:12px] max-[420px]:[@layer_rv9]:[font-size:11px]",
  "ct-form-row":
    "[@layer_rq7]:grid [@layer_rq7]:[grid-template-columns:1fr_1fr] [@layer_rq7]:[gap:15px] max-[780px]:[@layer_rsw]:[gap:10px] max-[420px]:[@layer_rv7]:[grid-template-columns:1fr] max-[420px]:[@layer_rv7]:[gap:0]",
  "ct-field":
    "[@layer_rq8]:flex [@layer_rq8]:items-center [@layer_rq8]:[gap:9px] [@layer_rq8]:[background:#030e1a] [@layer_rq8]:[border:1px_solid_#21324a] [@layer_rq8]:[border-radius:6px] [@layer_rq8]:[padding:12px_13px] [@layer_rq8]:[margin-bottom:15px] [@layer_rq8]:[color:#95a3b8] [@layer_rq8]:[min-width:0] [@layer_rq9]:[&_svg]:[width:17px] [@layer_rq9]:[&_svg]:[height:17px] [@layer_rq9]:[&_svg]:[stroke-width:1.3] [@layer_rqa]:[&_input]:[min-width:0] [@layer_rqa]:[&_input]:[width:100%] [@layer_rqa]:[&_input]:[border:0] [@layer_rqa]:[&_input]:[background:none] [@layer_rqa]:[&_input]:[outline:none] [@layer_rqa]:[&_input]:[color:#e8ebf5] [@layer_rqa]:[&_input]:[padding:0] [@layer_rqa]:[&_input]:[font-size:12px] [@layer_rqb]:[&_select]:[min-width:0] [@layer_rqb]:[&_select]:[width:100%] [@layer_rqb]:[&_select]:[border:0] [@layer_rqb]:[&_select]:[background:none] [@layer_rqb]:[&_select]:[outline:none] [@layer_rqb]:[&_select]:[color:#e8ebf5] [@layer_rqb]:[&_select]:[padding:0] [@layer_rqb]:[&_select]:[font-size:12px] [@layer_rqc]:[&_textarea]:[min-width:0] [@layer_rqc]:[&_textarea]:[width:100%] [@layer_rqc]:[&_textarea]:[border:0] [@layer_rqc]:[&_textarea]:[background:none] [@layer_rqc]:[&_textarea]:[outline:none] [@layer_rqc]:[&_textarea]:[color:#e8ebf5] [@layer_rqc]:[&_textarea]:[padding:0] [@layer_rqc]:[&_textarea]:[font-size:12px] [@layer_rqf]:[&:focus-within]:[border-color:#14bac2] [@layer_rqf]:[&:focus-within]:[box-shadow:0_0_0_1px_#14bac222] [@layer_rqg]:[&_select]:cursor-pointer [@layer_rqg]:[&_select]:[color:#a3adbe] [@layer_rqh]:[&_select:valid]:[color:#e8ebf5] [@layer_rqi]:[&_option]:[background:#071525] [@layer_rqi]:[&_option]:[color:#e8ebf5] [@layer_rql]:[&_textarea]:[min-height:126px] [@layer_rql]:[&_textarea]:[resize:vertical] [@layer_rql]:[&_textarea]:[line-height:1.5] max-[780px]:[@layer_rsx]:[padding:11px_10px] max-[780px]:[@layer_rsx]:[gap:7px] max-[780px]:[@layer_rsy]:[&_input]:[font-size:11px] max-[780px]:[@layer_rsz]:[&_select]:[font-size:11px] max-[780px]:[@layer_rt0]:[&_textarea]:[font-size:11px] max-[780px]:[@layer_rt1]:[&_svg]:[width:15px] max-[780px]:[@layer_rt1]:[&_svg]:[height:15px] max-[650px]:[@layer_ru3]:[padding:13px_12px] max-[650px]:[@layer_ru3]:[gap:9px] max-[650px]:[@layer_ru4]:[&_input]:[font-size:13px] max-[650px]:[@layer_ru5]:[&_select]:[font-size:13px] max-[650px]:[@layer_ru6]:[&_textarea]:[font-size:13px] max-[650px]:[@layer_ru7]:[&_svg]:[height:18px] max-[650px]:[@layer_ru7]:[&_svg]:[width:18px] max-[650px]:[@layer_ru9]:[&_textarea]:[min-height:147px] max-[420px]:[@layer_rva]:[&_input]:[font-size:12px] max-[420px]:[@layer_rvb]:[&_select]:[font-size:12px] max-[420px]:[@layer_rvc]:[&_textarea]:[font-size:12px] max-[420px]:[@layer_rvl]:[&_textarea]:[min-height:137px]",
  "ct-textarea":
    "[@layer_rqj]:items-start [@layer_rqj]:[min-height:154px] [@layer_rqk]:[&_svg]:[margin-top:2px] max-[650px]:[@layer_ru8]:[min-height:175px] max-[420px]:[@layer_rvk]:[min-height:165px]",
  "ct-consent":
    "[@layer_rqm]:flex [@layer_rqm]:items-start [@layer_rqm]:[gap:9px] [@layer_rqm]:[color:#d6ddeb] [@layer_rqm]:[font-size:10px] [@layer_rqm]:[line-height:1.5] [@layer_rqm]:[margin:3px_0_20px] [@layer_rqm]:cursor-pointer [@layer_rqn]:[&_input]:appearance-none [@layer_rqn]:[&_input]:grid [@layer_rqn]:[&_input]:[place-items:center] [@layer_rqn]:[&_input]:[width:14px] [@layer_rqn]:[&_input]:[height:14px] [@layer_rqn]:[&_input]:[border:1px_solid_#8090a9] [@layer_rqn]:[&_input]:[border-radius:2px] [@layer_rqn]:[&_input]:[background:#0c1828] [@layer_rqn]:[&_input]:[margin:1px_0_0] [@layer_rqn]:[&_input]:shrink-0 [@layer_rqn]:[&_input]:cursor-pointer [@layer_rqo]:[&_input:checked]:[background:var(--ct-cyan)] [@layer_rqo]:[&_input:checked]:[border-color:var(--ct-cyan)] max-[780px]:[@layer_rtd]:[font-size:9px] max-[650px]:[@layer_rua]:[font-size:11px] max-[650px]:[@layer_rub]:[&_input]:[width:15px] max-[650px]:[@layer_rub]:[&_input]:[height:15px] max-[420px]:[@layer_rvd]:[font-size:10px]",
  "ct-send":
    "[@layer_rqq]:inline-flex [@layer_rqq]:items-center [@layer_rqq]:justify-center [@layer_rqq]:[gap:10px] [@layer_rqq]:[background:linear-gradient(100deg,#00f2c8,#00e4ee)] [@layer_rqq]:[color:#002a32] [@layer_rqq]:[border:0] [@layer_rqq]:[border-radius:6px] [@layer_rqq]:[padding:12px_27px] [@layer_rqq]:[font-size:12px] [@layer_rqq]:font-bold [@layer_rqq]:[box-shadow:0_0_18px_#00e9e755] [@layer_rqr]:[&_svg]:[width:17px] [@layer_rqr]:[&_svg]:[height:17px] [@layer_rqs]:[&:hover]:[box-shadow:0_0_25px_#00e9e780] max-[650px]:[@layer_rur]:[font-size:13px] max-[650px]:[@layer_rur]:[padding:12px_25px]",
  "ct-store":
    "[@layer_rqu]:[padding-top:12px] [@layer_rqv]:[&>.ui-ct-gradient]:[font-size:25px] max-[1000px]:[@layer_rsf]:[&>.ui-ct-gradient]:[font-size:23px] max-[650px]:[@layer_ruc]:[padding-top:0] max-[650px]:[@layer_rud]:[&>.ui-ct-gradient]:[font-size:28px] max-[420px]:[@layer_rvh]:[&>.ui-ct-gradient]:[font-size:26px]",
  "ct-info-card":
    "[@layer_rqx]:[background:#031322b0] [@layer_rqx]:[border:1px_solid_#1d4058] [@layer_rqx]:[border-radius:9px] [@layer_rqx]:[padding:20px_20px] [@layer_rqz]:[&>div]:flex [@layer_rqz]:[&>div]:[gap:14px] [@layer_rqz]:[&>div]:items-start [@layer_rqz]:[&>div]:[margin-bottom:18px] [@layer_rr0]:[&>div:last-child]:[margin-bottom:0] [@layer_rr1]:[&_svg]:[color:var(--ct-cyan)] [@layer_rr1]:[&_svg]:[width:21px] [@layer_rr1]:[&_svg]:[height:21px] [@layer_rr1]:[&_svg]:[stroke-width:1.4] [@layer_rr2]:[&_p]:[font-size:11px] [@layer_rr2]:[&_p]:[line-height:1.6] [@layer_rr2]:[&_p]:[min-width:0] [@layer_rr2]:[&_p]:[color:#d2dfec] [@layer_rr2]:[&_p]:[overflow-wrap:anywhere] [@layer_rr3]:[&_strong]:block [@layer_rr4]:[&_span]:block [@layer_rr5]:[&_strong]:[font-size:12px] [@layer_rr5]:[&_strong]:[color:white] [@layer_rr5]:[&_strong]:font-semibold [@layer_rr6]:[&_a:hover]:[color:var(--ct-cyan)] max-[1000px]:[@layer_rs7]:[padding:17px] max-[780px]:[@layer_rt2]:[padding:15px_12px] max-[780px]:[@layer_rt4]:[&>div]:[gap:10px] max-[780px]:[@layer_rt4]:[&>div]:[margin-bottom:15px] max-[780px]:[@layer_rt5]:[&_p]:[font-size:10px] max-[780px]:[@layer_rt6]:[&_strong]:[font-size:11px] max-[780px]:[@layer_rte]:[&_svg]:[height:18px] max-[780px]:[@layer_rte]:[&_svg]:[width:18px] max-[650px]:[@layer_rue]:[padding:20px] max-[650px]:[@layer_rug]:[&_p]:[font-size:13px] max-[650px]:[@layer_ruh]:[&_strong]:[font-size:14px] max-[650px]:[@layer_rui]:[&_svg]:[height:22px] max-[650px]:[@layer_rui]:[&_svg]:[width:22px] max-[650px]:[@layer_ruj]:[&>div]:[gap:15px] max-[650px]:[@layer_ruj]:[&>div]:[margin-bottom:20px] max-[420px]:[@layer_rvi]:[&_p]:[font-size:12px]",
  "ct-hours-card":
    "[@layer_rqy]:[background:#031322b0] [@layer_rqy]:[border:1px_solid_#1d4058] [@layer_rqy]:[border-radius:9px] [@layer_rqy]:[padding:20px_20px] [@layer_rr7]:[margin-top:16px] [@layer_rr7]:[padding:16px_20px] [@layer_rr8]:[&_h3]:flex [@layer_rr8]:[&_h3]:items-center [@layer_rr8]:[&_h3]:[gap:12px] [@layer_rr8]:[&_h3]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rr8]:[&_h3]:[font-size:20px] [@layer_rr8]:[&_h3]:[letter-spacing:1px] [@layer_rr8]:[&_h3]:[color:#5edfeb] [@layer_rr8]:[&_h3]:font-medium [@layer_rr8]:[&_h3]:[margin-bottom:12px] [@layer_rr9]:[&_h3_svg]:[height:24px] [@layer_rr9]:[&_h3_svg]:[width:24px] [@layer_rr9]:[&_h3_svg]:[color:var(--ct-cyan)] [@layer_rra]:[&_dl]:[margin:0] [@layer_rrb]:[&_dl>div]:flex [@layer_rrb]:[&_dl>div]:justify-between [@layer_rrb]:[&_dl>div]:items-center [@layer_rrb]:[&_dl>div]:[gap:15px] [@layer_rrb]:[&_dl>div]:[padding:8px_0] [@layer_rrb]:[&_dl>div]:[border-bottom:1px_solid_#1b2b3b] [@layer_rrb]:[&_dl>div]:[color:#c1d2e4] [@layer_rrb]:[&_dl>div]:[font-size:10px] [@layer_rrc]:[&_dl>div:last-child]:[border-bottom:0] [@layer_rrd]:[&_dt]:font-medium [@layer_rre]:[&_dd]:[margin:0] [@layer_rre]:[&_dd]:text-right [@layer_rre]:[&_dd]:whitespace-nowrap max-[1000px]:[@layer_rs8]:[padding:17px] max-[780px]:[@layer_rt3]:[padding:15px_12px] max-[780px]:[@layer_rt7]:[&_dl>div]:[font-size:9px] max-[780px]:[@layer_rt7]:[&_dl>div]:[gap:8px] max-[650px]:[@layer_ruf]:[padding:20px] max-[650px]:[@layer_ruk]:[&_h3]:[font-size:22px] max-[650px]:[@layer_rul]:[&_dl>div]:[font-size:12px] max-[650px]:[@layer_rul]:[&_dl>div]:[padding:10px_0] max-[420px]:[@layer_rvj]:[&_dl>div]:[font-size:11px]",
  "ct-follow":
    "[@layer_rrf]:flex [@layer_rrf]:items-center [@layer_rrf]:[gap:24px] [@layer_rrf]:[margin-top:20px] [@layer_rrg]:[&_h3]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rrg]:[&_h3]:[color:#8bcbef] [@layer_rrg]:[&_h3]:[font-size:18px] [@layer_rrg]:[&_h3]:[letter-spacing:1px] [@layer_rrg]:[&_h3]:font-medium [@layer_rrg]:[&_h3]:whitespace-nowrap [@layer_rrh]:[&>div]:flex [@layer_rrh]:[&>div]:items-center [@layer_rrh]:[&>div]:[gap:15px] [@layer_rri]:[&_a]:grid [@layer_rri]:[&_a]:[place-items:center] [@layer_rri]:[&_a]:[border:1px_solid_#2a526d] [@layer_rri]:[&_a]:[background:#0d2235] [@layer_rri]:[&_a]:[color:#dfedf7] [@layer_rri]:[&_a]:[border-radius:50%] [@layer_rri]:[&_a]:[width:33px] [@layer_rri]:[&_a]:[height:33px] [@layer_rrj]:[&_svg]:[width:16px] [@layer_rrj]:[&_svg]:[height:16px] [@layer_rrj]:[&_svg]:[stroke-width:1.8] [@layer_rrk]:[&_a:hover]:[color:var(--ct-cyan)] [@layer_rrk]:[&_a:hover]:[border-color:var(--ct-cyan)] max-[1000px]:[@layer_rs9]:[gap:18px] max-[1000px]:[@layer_rsa]:[&>div]:[gap:12px] max-[1000px]:[@layer_rsb]:[&_a]:[width:29px] max-[1000px]:[@layer_rsb]:[&_a]:[height:29px] max-[1000px]:[@layer_rsc]:[&_h3]:[font-size:16px] max-[780px]:[@layer_rt8]:[gap:13px] max-[780px]:[@layer_rt9]:[&>div]:[gap:8px] max-[780px]:[@layer_rta]:[&_a]:[width:26px] max-[780px]:[@layer_rta]:[&_a]:[height:26px] max-[780px]:[@layer_rtb]:[&_svg]:[height:13px] max-[780px]:[@layer_rtb]:[&_svg]:[width:13px] max-[780px]:[@layer_rtc]:[&_h3]:[font-size:14px] max-[650px]:[@layer_rum]:[gap:25px] max-[650px]:[@layer_run]:[&>div]:[gap:17px] max-[650px]:[@layer_ruo]:[&_a]:[height:34px] max-[650px]:[@layer_ruo]:[&_a]:[width:34px] max-[650px]:[@layer_rup]:[&_svg]:[height:17px] max-[650px]:[@layer_rup]:[&_svg]:[width:17px] max-[650px]:[@layer_ruq]:[&_h3]:[font-size:19px] max-[420px]:[@layer_rve]:[gap:18px] max-[420px]:[@layer_rvf]:[&>div]:[gap:15px] max-[420px]:[@layer_rvg]:[&_a]:[height:31px] max-[420px]:[@layer_rvg]:[&_a]:[width:31px]",
  "ct-sr-only":
    "[@layer_rrl]:absolute [@layer_rrl]:[width:1px] [@layer_rrl]:[height:1px] [@layer_rrl]:overflow-hidden [@layer_rrl]:[clip:rect(0,0,0,0)]",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}

// Replace these placeholders with the store content API when available.
function Icon({ name, ...props }) {
  const paths = {
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    menu: "M3 6h18M3 12h18M3 18h18",
    headset: "M3 14v-3a9 9 0 0 1 18 0v3M3 12h4v8H3zM17 12h4v8h-4z",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    mail: "M3 4h18v16H3zM3 5l9 7 9-7",
    message: "M3 3h18v14H8l-5 4V3",
    send: "M22 2 9 15M22 2l-7 20-6-7-7-6 20-7",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    phone: "M6 2l4 5-3 3c2 4 3 5 7 7l3-3 5 4-2 4C10 23 1 14 2 4l4-2",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    instagram:
      "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M18 6h.01",
    facebook: "M15 22V12h4l1-4h-5V5c0-2 2-2 5-2V0h-4c-4 0-6 2-6 6v2H6v4h4v10",
    music: "M9 18V3h5c0 4 3 6 7 6M9 18a4 3 0 1 1-8 0 4 3 0 0 1 8 0",
    youtube: "M3 5h18v14H3zM10 8l6 4-6 4V8",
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
      <path d={paths[name] || paths.message} />
    </svg>
  );
}
export default function Contact() {
  const { storeDetails } = useStoreDetails();
  const store = {
    name: storeDetails.name,
    address: storeDetails.address,
    country: "United States of America (USA)",
    phone: storeDetails.phone,
    phoneLink: `tel:${storeDetails.phone.replace(/[^+0-9]/g, "")}`,
    email: storeDetails.email,
    heroImage: cmsImage("contact-us", "ct-hero.background"),
  };
  const hours = [["Opening hours", storeDetails.hours]];
  
  useWebsiteContent("contact-us");
  

  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submission = useRef(null);
  const sending = useRef(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    consent: false,
  });
  function updateField(event) {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
    setStatus("");
  }
  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true; setBusy(true); setFailed(false); setStatus("");
    const payload = JSON.stringify(form);
    try {
      if (!submission.current || submission.current.payload !== payload) submission.current = { payload, id: crypto.randomUUID() };
      const data = await submitContactQuery(form, submission.current.id);
      setStatus(data.message); submission.current = null;
      setForm({ name: "", email: "", subject: "", message: "", consent: false });
    } catch (error) { setFailed(true); setStatus(error.message); }
    finally { sending.current = false; setBusy(false); }
  }
  return (
    <div className={tw("ct-page")}>
      <StoreHeader />
      <section
        className={tw("ct-hero")}
        style={{ backgroundImage: `linear-gradient(90deg, rgba(2,11,23,0.9) 0%, rgba(2,11,23,0.6) 45%, rgba(2,11,23,0.15) 100%), url(${store.heroImage})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}
       hidden={cmsHidden("contact-us", "ct-hero")}>
        <div className={tw("ct-container ct-hero-inner")}>
          <div className={tw("ct-breadcrumb")}>
            <Link to={cmsText("contact-us", "ct-hero.url-1")}>{cmsText("contact-us", "ct-hero.text-2")}</Link>
            <span>›</span>
            <span>{cmsText("contact-us", "ct-hero.text-3")}</span>
          </div>
          <div className={tw("ct-hero-copy")}>
            <h1>{cmsText("contact-us", "ct-hero.text-4")}</h1>
            <h2>{cmsText("contact-us", "ct-hero.text-5")}</h2>
            <p>{cmsText("contact-us", "ct-hero.text-6")}<br />{cmsText("contact-us", "ct-hero.text-7")}</p>
            <div className={tw("ct-promises")}>
              {cmsList("contact-us", "ct-hero-items-1").map(([icon, title, text]) => (
                <div key={title}>
                  <Icon name={icon} />
                  <span>
                    <strong>{title}</strong>
                    <small>{text}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className={tw("ct-container ct-content")}>
        <section className={tw("ct-message-panel")} hidden={cmsHidden("contact-us", "ct-message-panel")}>
          <h2 className={tw("ct-gradient")}>{cmsText("contact-us", "ct-message-panel.text-1")}</h2>
          <p className={tw("ct-subtitle")}>{cmsText("contact-us", "ct-message-panel.text-2")}</p>
          <form onSubmit={submit} aria-busy={busy}>
            <div className={tw("ct-form-row")}>
              <label className={tw("ct-field")}>
                <Icon name="user" />
                <span className={tw("ct-sr-only")}>{cmsText("contact-us", "ct-message-panel.text-3")}</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder={cmsText("contact-us", "ct-message-panel.text-4")}
                  required
                  maxLength={120}
                  value={form.name}
                  disabled={busy}
                  onChange={updateField}
                />
              </label>
              <label className={tw("ct-field")}>
                <Icon name="mail" />
                <span className={tw("ct-sr-only")}>{cmsText("contact-us", "ct-message-panel.text-5")}</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder={cmsText("contact-us", "ct-message-panel.text-6")}
                  required
                  maxLength={254}
                  value={form.email}
                  disabled={busy}
                  onChange={updateField}
                />
              </label>
            </div>
            <label className={tw("ct-field ct-select")}>
              <Icon name="message" />
              <span className={tw("ct-sr-only")}>{cmsText("contact-us", "ct-message-panel.text-7")}</span>
              <select
                name="subject"
                required
                value={form.subject}
                disabled={busy}
                  onChange={updateField}
              >
                <option value="" disabled>{cmsText("contact-us", "ct-message-panel.text-8")}</option>
                {cmsList("contact-us", "ct-message-panel-items-2").map((subject) => (
                  <option key={subject}>{subject}</option>
                ))}
              </select>
            </label>
            <label className={tw("ct-field ct-textarea")}>
              <Icon name="message" />
              <span className={tw("ct-sr-only")}>{cmsText("contact-us", "ct-message-panel.text-9")}</span>
              <textarea
                name="message"
                placeholder={cmsText("contact-us", "ct-message-panel.text-10")}
                required
                minLength={10}
                maxLength={5000}
                value={form.message}
                disabled={busy}
                  onChange={updateField}
              />
            </label>
            <label className={tw("ct-consent")}>
              <input
                type="checkbox"
                name="consent"
                required
                checked={form.consent}
                disabled={busy}
                  onChange={updateField}
              />
              <span>{cmsText("contact-us", "ct-message-panel.text-11")}</span>
            </label>
            <button className={tw("ct-send")} type="submit" disabled={busy}>
              <Icon name="send" />{busy ? "Submitting..." : cmsText("contact-us", "ct-message-panel.text-12")}</button>
            <p className={tw("ct-form-status")} role={failed ? "alert" : "status"}>
              {status}
            </p>
          </form>
        </section>
        <aside className={tw("ct-store")} hidden={cmsHidden("contact-us", "ct-store")}>
          <h2 className={tw("ct-gradient")}>{cmsText("contact-us", "ct-store.text-1")}</h2>
          <p className={tw("ct-subtitle")}>{cmsText("contact-us", "ct-store.text-2")}</p>
          <div className={tw("ct-info-card")}>
            <div>
              <Icon name="pin" />
              <p>
                <strong>{store.name}</strong>
                <span>{store.address}</span>
                <span>{store.country}</span>
              </p>
            </div>
            <div>
              <Icon name="phone" />
              <p>
                <span>{cmsText("contact-us", "ct-store.text-3")}{store.phone ? <a href={store.phoneLink}>{store.phone}</a> : "Phone details will be confirmed here"}
                </span>
              </p>
            </div>
            <div>
              <Icon name="mail" />
              <p>
                <span>{cmsText("contact-us", "ct-store.text-4")}{store.email ? <a href={`mailto:${store.email}`}>{store.email}</a> : "Email details will be confirmed here"}
                </span>
              </p>
            </div>
          </div>
          <section className={tw("ct-hours-card")} hidden={cmsHidden("contact-us", "ct-hours-card")}>
            <h3>
              <Icon name="clock" />{cmsText("contact-us", "ct-hours-card.text-1")}</h3>
            <dl>
              {hours.map(([day, time]) => (
                <div key={day}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className={tw("ct-follow")}>
            <h3>{cmsText("contact-us", "ct-store.text-5")}</h3>
            <div>
              {cmsList("contact-us", "ct-store-items-3").map(([icon, label, url]) => (
                <a
                  key={label}
                  href={url}
                  aria-label={label}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon name={icon} />
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
