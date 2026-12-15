import { pickupOnly } from "../../shared/commercePhase";
import ProductReviewForm from "../src/components/ProductReviewForm.jsx";
import { useProductReviews } from "../src/lib/productReviews.js";
import { useWebsiteContent, cmsText, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import { useNavigate } from "react-router-dom";
import { useShopping } from "../src/lib/useShopping.js";
import { addCart, toggleWishlist } from "../src/lib/shoppingStore.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import ProductRichText from "../src/lib/ProductRichText.jsx";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL, useCatalog, productPath } from "../src/lib/catalog.js";
import { Link, useParams } from "react-router-dom";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "pd-page":
    "[@layer_r13x]:[--pd-cyan:#00e7e8] [@layer_r13x]:[background:radial-gradient(ellipse_at_0_15%,#35203f40,transparent_40%),radial-gradient(ellipse_at_85%_10%,#07445338,transparent_45%),linear-gradient(115deg,#0a0c1d,#06111d_65%,#080a19)] [@layer_r13x]:[color:#f6f7fb] [@layer_r13x]:[min-height:100vh] [@layer_r13x]:[font:15px/1.45_'Barlow',Arial,sans-serif] [@layer_r13x]:overflow-hidden [@layer_r13y]:[&_*]:box-border [@layer_r13z]:[&_h1]:[margin:0] [@layer_r140]:[&_h2]:[margin:0] [@layer_r141]:[&_h3]:[margin:0] [@layer_r142]:[&_p]:[margin:0] [@layer_r143]:[&_a]:[color:inherit] [@layer_r143]:[&_a]:no-underline [@layer_r144]:[&_button]:[font:inherit] [@layer_r145]:[&_input]:[font:inherit] [@layer_r146]:[&_select]:[font:inherit] [@layer_r147]:[&_textarea]:[font:inherit] [@layer_r148]:[&_button]:cursor-pointer [@layer_r149]:[&_svg]:[width:23px] [@layer_r149]:[&_svg]:[height:23px] [@layer_r149]:[&_svg]:shrink-0 [@layer_r14a]:[&_:focus-visible]:[outline:2px_solid_var(--pd-cyan)] [@layer_r14a]:[&_:focus-visible]:[outline-offset:4px] motion-reduce:[@layer_r1fu]:[&_*]:[transition:none] motion-reduce:[@layer_r1fu]:[&_*]:[scroll-behavior:auto]",
  "pd-container":
    "[@layer_r14b]:[width:min(1280px,89%)] [@layer_r14b]:[margin-inline:auto] max-[800px]:[@layer_r1b7]:[width:91%]",
  "pd-announcement":
    "[@layer_r14c]:flex [@layer_r14c]:items-center [@layer_r14c]:justify-center [@layer_r14c]:[gap:8px] [@layer_r14c]:[height:34px] [@layer_r14c]:[font-size:12px] [@layer_r14c]:[background:linear-gradient(90deg,#091322,#001822,#0b0e1d)] [@layer_r14c]:relative [@layer_r14d]:[&>span]:[padding-inline:25px] [@layer_r14d]:[&>span]:[font-size:22px] [@layer_r14d]:[&>span]:[color:var(--pd-cyan)] [@layer_r14e]:[&>svg]:[color:var(--pd-cyan)] [@layer_r14e]:[&>svg]:[width:24px] [@layer_r14e]:[&>svg]:[height:24px] [@layer_r14f]:[&>div]:flex [@layer_r14f]:[&>div]:[gap:9px] [@layer_r14f]:[&>div]:absolute [@layer_r14f]:[&>div]:[right:9%] [@layer_r14f]:[&>div]:[font-size:11px] max-[800px]:[@layer_r1c9]:[&>div]:[right:4.5%] max-[800px]:[@layer_r1c9]:[&>div]:[font-size:10px] max-[650px]:[@layer_r1ce]:[&>div]:hidden max-[650px]:[@layer_r1cf]:[font-size:10px] max-[650px]:[@layer_r1cf]:[height:30px] max-[650px]:[@layer_r1cg]:[&>span]:[padding-inline:13px] max-[650px]:[@layer_r1ch]:[&>svg]:[width:19px] max-[650px]:[@layer_r1ch]:[&>svg]:[height:19px]",
  "pd-header":
    "[@layer_r14g]:[height:78px] [@layer_r14g]:flex [@layer_r14g]:justify-between [@layer_r14g]:items-center [@layer_r14g]:[gap:30px] [@layer_r14k]:[&_nav]:flex [@layer_r14k]:[&_nav]:[gap:30px] [@layer_r14k]:[&_nav]:[font-size:13px] [@layer_r14k]:[&_nav]:font-medium [@layer_r14l]:[&_nav_a:hover]:[color:var(--pd-cyan)] max-[1200px]:[@layer_r19a]:[&_nav]:[gap:25px] max-[1000px]:[@layer_r19t]:[&_nav]:[gap:20px] max-[1000px]:[@layer_r19t]:[&_nav]:[font-size:12px] max-[800px]:[@layer_r1b3]:[&_nav]:[gap:15px] max-[800px]:[@layer_r1b3]:[&_nav]:[font-size:11px] max-[650px]:[@layer_r1ci]:[height:70px] max-[650px]:[@layer_r1ci]:relative max-[650px]:[@layer_r1ci]:[z-index:3] max-[650px]:[@layer_r1cj]:[&_nav]:hidden max-[650px]:[@layer_r1cj]:[&_nav]:absolute max-[650px]:[@layer_r1cj]:[&_nav]:[top:67px] max-[650px]:[@layer_r1cj]:[&_nav]:[left:0] max-[650px]:[@layer_r1cj]:[&_nav]:[right:0] max-[650px]:[@layer_r1cj]:[&_nav]:[background:#08192a] max-[650px]:[@layer_r1cj]:[&_nav]:[border:1px_solid_#2d405c] max-[650px]:[@layer_r1cj]:[&_nav]:[border-radius:9px] max-[650px]:[@layer_r1cj]:[&_nav]:[padding:20px] max-[650px]:[@layer_r1cj]:[&_nav]:[gap:20px] max-[650px]:[@layer_r1cj]:[&_nav]:flex-wrap max-[650px]:[@layer_r1cj]:[&_nav]:[font-size:13px] max-[650px]:[@layer_r1ck]:[&_nav.ui-is-open]:flex",
  "pd-logo":
    "[@layer_r14h]:flex [@layer_r14h]:flex-col [@layer_r14h]:items-center [@layer_r14h]:[line-height:1] [@layer_r14h]:[width:max-content] [@layer_r14i]:[&>span]:[font-family:'Caveat',cursive] [@layer_r14i]:[&>span]:[font-size:27px] [@layer_r14i]:[&>span]:[color:var(--pd-cyan)] [@layer_r14i]:[&>span]:[height:27px] [@layer_r14i]:[&>span]:[transform:rotate(-10deg)] [@layer_r14j]:[&_strong]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r14j]:[&_strong]:[font-size:21px] [@layer_r14j]:[&_strong]:font-bold [@layer_r14j]:[&_strong]:whitespace-nowrap max-[800px]:[@layer_r1b4]:[&_strong]:[font-size:18px] max-[650px]:[@layer_r1cn]:[&_strong]:[font-size:20px]",
  "pd-header-actions":
    "[@layer_r14m]:flex [@layer_r14m]:items-center [@layer_r14m]:[gap:27px] [@layer_r14n]:[&_button]:flex [@layer_r14n]:[&_button]:[background:none] [@layer_r14n]:[&_button]:[border:0] [@layer_r14n]:[&_button]:[padding:0] [@layer_r14n]:[&_button]:[color:white] [@layer_r14o]:[&_svg]:[height:25px] [@layer_r14o]:[&_svg]:[width:25px] [@layer_r14p]:[&_.ui-pd-menu]:hidden max-[1000px]:[@layer_r19u]:[gap:24px] max-[800px]:[@layer_r1b5]:[gap:20px] max-[800px]:[@layer_r1b6]:[&_svg]:[width:22px] max-[800px]:[@layer_r1b6]:[&_svg]:[height:22px] max-[650px]:[@layer_r1cl]:[&_.ui-pd-menu]:flex max-[650px]:[@layer_r1cm]:[gap:22px] max-[420px]:[@layer_r1ee]:[gap:19px]",
  "pd-cart":
    "[@layer_r14q]:relative [@layer_r14r]:[&_small]:absolute [@layer_r14r]:[&_small]:[right:-7px] [@layer_r14r]:[&_small]:[top:-6px] [@layer_r14r]:[&_small]:[background:var(--pd-cyan)] [@layer_r14r]:[&_small]:[color:#06303a] [@layer_r14r]:[&_small]:[width:15px] [@layer_r14r]:[&_small]:[height:15px] [@layer_r14r]:[&_small]:grid [@layer_r14r]:[&_small]:[place-items:center] [@layer_r14r]:[&_small]:[border-radius:50%] [@layer_r14r]:[&_small]:[font-size:9px]",
  "pd-breadcrumb":
    "[@layer_r14s]:flex [@layer_r14s]:items-center [@layer_r14s]:[gap:10px] [@layer_r14s]:[font-size:12px] [@layer_r14s]:[padding:18px_0_22px] [@layer_r14s]:[color:#d5dceb] max-[650px]:[@layer_r1co]:[font-size:11px] max-[650px]:[@layer_r1co]:[gap:8px] max-[650px]:[@layer_r1co]:[padding:17px_0_20px] max-[420px]:[@layer_r1fq]:[font-size:10px] max-[420px]:[@layer_r1fq]:[gap:7px]",
  "pd-product-layout":
    "[@layer_r14t]:grid [@layer_r14t]:[grid-template-columns:repeat(2,minmax(0,1fr))] [@layer_r14t]:[&>div]:min-w-0 [@layer_r14t]:[&>div]:w-full [@layer_r14t]:[gap:34px] [@layer_r14t]:[padding-bottom:15px] [@layer_r14t]:[align-items:start] max-[1200px]:[@layer_r19b]:[gap:30px] max-[1000px]:[@layer_r19v]:[gap:27px] max-[800px]:[@layer_r1b8]:[gap:22px] max-[650px]:[@layer_r1cp]:[grid-template-columns:1fr] max-[650px]:[@layer_r1cp]:[gap:26px] max-[650px]:[@layer_r1cp]:[padding-bottom:24px]",
  "pd-gallery":
    "[@layer_r14u]:grid [@layer_r14u]:[grid-template-columns:100px_minmax(0,1fr)] [@layer_r14u]:[gap:27px] max-[1200px]:[@layer_r19c]:[grid-template-columns:90px_minmax(0,1fr)] max-[1200px]:[@layer_r19c]:[gap:24px] max-[1000px]:[@layer_r19w]:[grid-template-columns:78px_minmax(0,1fr)] max-[1000px]:[@layer_r19w]:[gap:21px] max-[800px]:[@layer_r1b9]:[grid-template-columns:1fr] max-[800px]:[@layer_r1b9]:[gap:12px] max-[650px]:[@layer_r1cq]:[grid-template-columns:65px_minmax(0,1fr)] max-[650px]:[@layer_r1cq]:[gap:17px] max-[420px]:[@layer_r1ef]:[grid-template-columns:54px_minmax(0,1fr)] max-[420px]:[@layer_r1ef]:[gap:13px]",
  "pd-thumbnails":
    "[@layer_r14v]:flex [@layer_r14v]:flex-col [@layer_r14v]:[gap:10px] [@layer_r14w]:[&>button]:[width:100%] [@layer_r14w]:[&>button]:[aspect-ratio:1.2] [@layer_r14w]:[&>button]:[border:1px_solid_#3c3e54] [@layer_r14w]:[&>button]:[border-radius:7px] [@layer_r14w]:[&>button]:overflow-hidden [@layer_r14w]:[&>button]:[background:radial-gradient(ellipse_at_50%_70%,#28546555,transparent_70%),#0b1220] [@layer_r14w]:[&>button]:[color:#7e97b3] [@layer_r14w]:[&>button]:grid [@layer_r14w]:[&>button]:[place-items:center] [@layer_r14w]:[&>button]:[padding:4px] [@layer_r14x]:[&>button:nth-child(2)]:[background:radial-gradient(ellipse_at_50%_60%,#7533a950,transparent_70%),#0b0d1b] [@layer_r14y]:[&>button:nth-child(4)]:[background:radial-gradient(ellipse_at_50%_50%,#53418c55,transparent_70%),#0b1524] [@layer_r14z]:[&>button.ui-selected]:[border:2px_solid_var(--pd-cyan)] [@layer_r14z]:[&>button.ui-selected]:[box-shadow:0_0_0_3px_#081824,0_0_8px_#00e7e82f] [@layer_r14z]:[&>button.ui-selected]:[color:var(--pd-cyan)] [@layer_r150]:[&_img]:[width:100%] [@layer_r150]:[&_img]:[height:100%] [@layer_r150]:[&_img]:[object-fit:cover] [@layer_r150]:[&_img]:[border-radius:4px] [@layer_r151]:[&_.ui-pd-more-images]:[align-self:center] [@layer_r151]:[&_.ui-pd-more-images]:[border:0] [@layer_r151]:[&_.ui-pd-more-images]:[border-radius:50%] [@layer_r151]:[&_.ui-pd-more-images]:[width:39px] [@layer_r151]:[&_.ui-pd-more-images]:[height:39px] [@layer_r151]:[&_.ui-pd-more-images]:[aspect-ratio:auto] [@layer_r151]:[&_.ui-pd-more-images]:[background:#142031] [@layer_r151]:[&_.ui-pd-more-images]:[color:#e6ebf4] [@layer_r151]:[&_.ui-pd-more-images]:[margin-top:5px] max-[800px]:[@layer_r1ba]:flex-row max-[800px]:[@layer_r1ba]:[grid-row:2] max-[800px]:[@layer_r1ba]:[gap:8px] max-[800px]:[@layer_r1bb]:[&>button]:[width:20%] max-[800px]:[@layer_r1bb]:[&>button]:[aspect-ratio:1.2] max-[800px]:[@layer_r1bc]:[&_.ui-pd-more-images]:hidden max-[650px]:[@layer_r1cr]:[grid-row:auto] max-[650px]:[@layer_r1cr]:flex-col max-[650px]:[@layer_r1cr]:[gap:9px] max-[650px]:[@layer_r1cs]:[&>button]:[width:100%] max-[650px]:[@layer_r1cs]:[&>button]:[aspect-ratio:1.05] max-[650px]:[@layer_r1ct]:[&_.ui-pd-more-images]:grid max-[650px]:[@layer_r1ct]:[&_.ui-pd-more-images]:[height:33px] max-[650px]:[@layer_r1ct]:[&_.ui-pd-more-images]:[width:33px] max-[420px]:[@layer_r1eg]:[gap:8px]",
  "pd-more-images":
    "[@layer_r152]:[&_svg]:[transform:rotate(90deg)] [@layer_r152]:[&_svg]:[height:19px] [@layer_r152]:[&_svg]:[width:19px]",
  "pd-main-image":
    "[@layer_r153]:[aspect-ratio:.9] [@layer_r153]:relative [@layer_r153]:[border:1px_solid_#696d80] [@layer_r153]:[border-radius:9px] [@layer_r153]:overflow-hidden [@layer_r153]:[background:radial-gradient(ellipse_at_30%_60%,#087aa842,transparent_65%),radial-gradient(ellipse_at_90%_25%,#5c267c50,transparent_60%),#060e1c] [@layer_r153]:[box-shadow:0_0_6px_#eee2] [@layer_r154]:[&>img]:[width:100%] [@layer_r154]:[&>img]:[height:100%] [@layer_r154]:[&>img]:[object-fit:cover] max-[1000px]:[@layer_r19x]:[aspect-ratio:.83] max-[800px]:[@layer_r1bd]:[aspect-ratio:.82] max-[650px]:[@layer_r1cu]:[aspect-ratio:.94] max-[420px]:[@layer_r1eh]:[aspect-ratio:.87]",
  "pd-placeholder":
    "[@layer_r155]:absolute [@layer_r155]:[inset:0] [@layer_r155]:flex [@layer_r155]:items-center [@layer_r155]:justify-center [@layer_r155]:flex-col [@layer_r155]:[gap:12px] [@layer_r155]:[color:#7893b0] [@layer_r156]:[&_svg]:[width:42px] [@layer_r156]:[&_svg]:[height:42px] [@layer_r156]:[&_svg]:[stroke-width:1] [@layer_r157]:[&>span]:[font-size:12px] [@layer_r157]:[&>span]:[letter-spacing:.5px] [@layer_r157]:[&>span]:text-center [@layer_r157]:[&>span]:[padding:0_10px] max-[420px]:[@layer_r1fr]:[&>span]:[font-size:10px]",
  "pd-puff-badge":
    "[@layer_r158]:absolute [@layer_r158]:[right:5%] [@layer_r158]:[top:4%] [@layer_r158]:[border:1px_solid_var(--pd-cyan)] [@layer_r158]:[height:84px] [@layer_r158]:[width:84px] [@layer_r158]:[border-radius:50%] [@layer_r158]:flex [@layer_r158]:items-center [@layer_r158]:justify-center [@layer_r158]:flex-col [@layer_r158]:[color:var(--pd-cyan)] [@layer_r158]:[font-size:15px] [@layer_r158]:font-semibold [@layer_r158]:[line-height:1.1] [@layer_r158]:[background:#020c18a6] [@layer_r158]:[box-shadow:0_0_15px_#00e7e844] [@layer_r159]:[&_strong]:[font-size:21px] [@layer_r159]:[&_strong]:[color:white] max-[1000px]:[@layer_r1a1]:[height:75px] max-[1000px]:[@layer_r1a1]:[width:75px] max-[1000px]:[@layer_r1a1]:[font-size:13px] max-[1000px]:[@layer_r1a2]:[&_strong]:[font-size:19px] max-[420px]:[@layer_r1ei]:[width:65px] max-[420px]:[@layer_r1ei]:[height:65px] max-[420px]:[@layer_r1ei]:[font-size:11px] max-[420px]:[@layer_r1ej]:[&_strong]:[font-size:18px]",
  "pd-image-prev":
    "[@layer_r15a]:absolute [@layer_r15a]:[top:45%] [@layer_r15a]:[height:46px] [@layer_r15a]:[width:46px] [@layer_r15a]:grid [@layer_r15a]:[place-items:center] [@layer_r15a]:[border-radius:50%] [@layer_r15a]:[background:#040b1e7a] [@layer_r15a]:[color:white] [@layer_r15a]:[border:1px_solid_#b4c0ce] [@layer_r15a]:[padding:0] [@layer_r15c]:[left:15px] [@layer_r15d]:[&_svg]:[transform:rotate(180deg)] max-[420px]:[@layer_r1ek]:[width:34px] max-[420px]:[@layer_r1ek]:[height:34px] max-[420px]:[@layer_r1em]:[left:10px] max-[420px]:[@layer_r1eo]:[&_svg]:[width:19px] max-[420px]:[@layer_r1eo]:[&_svg]:[height:19px]",
  "pd-image-next":
    "[@layer_r15b]:absolute [@layer_r15b]:[top:45%] [@layer_r15b]:[height:46px] [@layer_r15b]:[width:46px] [@layer_r15b]:grid [@layer_r15b]:[place-items:center] [@layer_r15b]:[border-radius:50%] [@layer_r15b]:[background:#040b1e7a] [@layer_r15b]:[color:white] [@layer_r15b]:[border:1px_solid_#b4c0ce] [@layer_r15b]:[padding:0] [@layer_r15e]:[right:15px] max-[420px]:[@layer_r1el]:[width:34px] max-[420px]:[@layer_r1el]:[height:34px] max-[420px]:[@layer_r1en]:[right:10px] max-[420px]:[@layer_r1ep]:[&_svg]:[width:19px] max-[420px]:[@layer_r1ep]:[&_svg]:[height:19px]",
  "pd-expand":
    "[@layer_r15f]:absolute [@layer_r15f]:[right:15px] [@layer_r15f]:[bottom:15px] [@layer_r15f]:[border:0] [@layer_r15f]:[border-radius:50%] [@layer_r15f]:[height:38px] [@layer_r15f]:[width:38px] [@layer_r15f]:[background:#081021a8] [@layer_r15f]:[color:white] [@layer_r15f]:[padding:8px] [@layer_r15f]:flex",
  "pd-gallery-tools":
    "[@layer_r15g]:flex [@layer_r15g]:items-center [@layer_r15g]:justify-center [@layer_r15g]:[gap:36px] [@layer_r15g]:[padding:16px_0_24px] [@layer_r15g]:[margin-left:125px] [@layer_r15g]:[color:#c4d7eb] [@layer_r15h]:[&_button]:flex [@layer_r15h]:[&_button]:items-center [@layer_r15h]:[&_button]:[gap:10px] [@layer_r15h]:[&_button]:[font-size:12px] [@layer_r15h]:[&_button]:whitespace-nowrap [@layer_r15i]:[&>span]:flex [@layer_r15i]:[&>span]:items-center [@layer_r15i]:[&>span]:[gap:10px] [@layer_r15i]:[&>span]:[font-size:12px] [@layer_r15i]:[&>span]:whitespace-nowrap [@layer_r15j]:[&_button]:[border:0] [@layer_r15j]:[&_button]:[background:none] [@layer_r15j]:[&_button]:[color:inherit] [@layer_r15j]:[&_button]:[padding:0] [@layer_r15k]:[&_svg]:[width:22px] [@layer_r15k]:[&_svg]:[height:22px] [@layer_r15l]:[&_button:hover]:[color:var(--pd-cyan)] max-[1200px]:[@layer_r19d]:[gap:30px] max-[1200px]:[@layer_r19d]:[margin-left:114px] max-[1000px]:[@layer_r19y]:[gap:22px] max-[1000px]:[@layer_r19y]:[margin-left:95px] max-[1000px]:[@layer_r19z]:[&_button]:[font-size:11px] max-[1000px]:[@layer_r19z]:[&_button]:[gap:8px] max-[1000px]:[@layer_r1a0]:[&>span]:[font-size:11px] max-[1000px]:[@layer_r1a0]:[&>span]:[gap:8px] max-[800px]:[@layer_r1be]:[margin-left:0] max-[800px]:[@layer_r1be]:[gap:18px] max-[800px]:[@layer_r1be]:flex-wrap max-[800px]:[@layer_r1be]:[padding-top:14px] max-[800px]:[@layer_r1bf]:[&>span]:[font-size:10px] max-[800px]:[@layer_r1bf]:[&>span]:[gap:6px] max-[800px]:[@layer_r1bg]:[&_button]:[font-size:10px] max-[800px]:[@layer_r1bg]:[&_button]:[gap:6px] max-[800px]:[@layer_r1bh]:[&_svg]:[height:19px] max-[800px]:[@layer_r1bh]:[&_svg]:[width:19px] max-[650px]:[@layer_r1cv]:[margin-left:80px] max-[650px]:[@layer_r1cv]:justify-between max-[650px]:[@layer_r1cv]:[gap:10px] max-[650px]:[@layer_r1cv]:[padding-bottom:20px] max-[650px]:[@layer_r1cv]:flex-nowrap max-[650px]:[@layer_r1cw]:[&_button]:[font-size:10px] max-[650px]:[@layer_r1cw]:[&_button]:[gap:6px] max-[650px]:[@layer_r1cx]:[&>span]:[font-size:10px] max-[650px]:[@layer_r1cx]:[&>span]:[gap:6px] max-[420px]:[@layer_r1eq]:[margin-left:64px] max-[420px]:[@layer_r1eq]:[gap:8px] max-[420px]:[@layer_r1eq]:flex-wrap max-[420px]:[@layer_r1eq]:justify-center max-[420px]:[@layer_r1er]:[&>span]:[font-size:9px] max-[420px]:[@layer_r1es]:[&_button]:[font-size:9px] max-[420px]:[@layer_r1et]:[&_svg]:[height:18px] max-[420px]:[@layer_r1et]:[&_svg]:[width:18px]",
  "pd-feature-strip":
    "[@layer_r15m]:grid [@layer_r15m]:[grid-template-columns:repeat(5,1fr)] [@layer_r15m]:[border:1px_solid_#16223b] [@layer_r15m]:[background:#020b17b0] [@layer_r15m]:[border-radius:7px] [@layer_r15m]:[padding:20px_0] [@layer_r15n]:[&>div]:flex [@layer_r15n]:[&>div]:flex-col [@layer_r15n]:[&>div]:items-center [@layer_r15n]:[&>div]:[border-right:1px_solid_#27304a] [@layer_r15n]:[&>div]:text-center [@layer_r15n]:[&>div]:[padding:0_10px] [@layer_r15o]:[&>div:last-child]:[border:0] [@layer_r15p]:[&_svg]:[color:var(--pd-cyan)] [@layer_r15p]:[&_svg]:[height:33px] [@layer_r15p]:[&_svg]:[width:33px] [@layer_r15p]:[&_svg]:[margin-bottom:10px] [@layer_r15p]:[&_svg]:[stroke-width:1.3] [@layer_r15q]:[&_strong]:[font-size:12px] [@layer_r15q]:[&_strong]:[color:#c7f1fc] [@layer_r15q]:[&_strong]:[line-height:1.3] [@layer_r15r]:[&_span]:[font-size:10px] [@layer_r15r]:[&_span]:[color:#c2c9e0] [@layer_r15r]:[&_span]:[margin-top:3px] [@layer_r15r]:[&_span]:[line-height:1.3] max-[1000px]:[@layer_r1an]:[padding-block:18px] max-[1000px]:[@layer_r1ao]:[&_strong]:[font-size:11px] max-[1000px]:[@layer_r1ap]:[&_span]:[font-size:9px] max-[1000px]:[@layer_r1aq]:[&>div]:[padding-inline:8px] max-[800px]:[@layer_r1bi]:[grid-template-columns:repeat(3,1fr)] max-[800px]:[@layer_r1bi]:[gap:15px_0] max-[800px]:[@layer_r1bj]:[&>div:nth-child(3)]:[border:0] max-[800px]:[@layer_r1bk]:[&>div]:[padding-inline:7px] max-[800px]:[@layer_r1bl]:[&_svg]:[width:28px] max-[800px]:[@layer_r1bl]:[&_svg]:[height:28px] max-[650px]:[@layer_r1cy]:[grid-template-columns:repeat(5,1fr)] max-[650px]:[@layer_r1cy]:[gap:0] max-[650px]:[@layer_r1cy]:[padding-block:17px] max-[650px]:[@layer_r1cz]:[&>div:nth-child(3)]:[border-right:1px_solid_#27304a] max-[650px]:[@layer_r1d0]:[&_strong]:[font-size:9px] max-[650px]:[@layer_r1d1]:[&_span]:[font-size:8px] max-[650px]:[@layer_r1d2]:[&_svg]:[height:27px] max-[650px]:[@layer_r1d2]:[&_svg]:[width:27px] max-[650px]:[@layer_r1d2]:[&_svg]:[margin-bottom:9px] max-[650px]:[@layer_r1d3]:[&>div]:[padding-inline:5px] max-[420px]:[@layer_r1eu]:[grid-template-columns:repeat(3,1fr)] max-[420px]:[@layer_r1eu]:[gap:16px_0] max-[420px]:[@layer_r1ev]:[&>div:nth-child(3)]:[border:0] max-[420px]:[@layer_r1ew]:[&_strong]:[font-size:10px] max-[420px]:[@layer_r1ex]:[&_span]:[font-size:9px]",
  "pd-purchase":
    "[@layer_r15s]:[margin-top:-15px] max-[800px]:[@layer_r1bn]:[margin-top:0]",
  "pd-best-seller":
    "[@layer_r15t]:inline-flex [@layer_r15t]:[border:1px_solid_var(--pd-cyan)] [@layer_r15t]:[background:#03222a] [@layer_r15t]:[color:var(--pd-cyan)] [@layer_r15t]:[border-radius:8px] [@layer_r15t]:[padding:3px_10px] [@layer_r15t]:[font-size:12px] [@layer_r15t]:[box-shadow:0_0_13px_#00e7e824] [@layer_r15t]:[margin-bottom:12px]",
  "pd-title-row":
    "[@layer_r15u]:flex [@layer_r15u]:items-start [@layer_r15u]:justify-between [@layer_r15u]:[gap:12px] [@layer_r15v]:[&_h1]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r15v]:[&_h1]:[font-size:27px] [@layer_r15v]:[&_h1]:[line-height:1.05] [@layer_r15v]:[&_h1]:[letter-spacing:1px] [@layer_r15v]:[&_h1]:font-bold [@layer_r15w]:[&_h1>span]:[background:linear-gradient(90deg,#d67bf0,#8b9fed_40%,#00e4e6_70%)] [@layer_r15w]:[&_h1>span]:[background-clip:text] [@layer_r15w]:[&_h1>span]:[color:transparent] max-[1200px]:[@layer_r19e]:[&_h1]:[font-size:25px] max-[1000px]:[@layer_r1a3]:[&_h1]:[font-size:23px] max-[1000px]:[@layer_r1a3]:[&_h1]:[letter-spacing:.6px] max-[800px]:[@layer_r1bm]:[&_h1]:[font-size:24px] max-[650px]:[@layer_r1d4]:[&_h1]:[font-size:30px] max-[650px]:[@layer_r1d4]:[&_h1]:[letter-spacing:1px] max-[420px]:[@layer_r1ey]:[&_h1]:[font-size:28px] max-[420px]:[@layer_r1ey]:[&_h1]:[letter-spacing:.5px]",
  "pd-wish":
    "[@layer_r15x]:grid [@layer_r15x]:[place-items:center] [@layer_r15x]:[background:#06202a] [@layer_r15x]:[border:1px_solid_#08666f] [@layer_r15x]:[color:var(--pd-cyan)] [@layer_r15x]:[border-radius:50%] [@layer_r15x]:[width:28px] [@layer_r15x]:[height:28px] [@layer_r15x]:[padding:5px] [@layer_r15x]:shrink-0 [@layer_r15y]:[&_svg]:[height:18px] [@layer_r15y]:[&_svg]:[width:18px] [@layer_r15z]:[&.ui-selected_svg]:[fill:#00e7e850]",
  "pd-related-wish":
    "[@layer_r160]:[&.ui-selected_svg]:[fill:#00e7e850] [@layer_r18f]:absolute [@layer_r18f]:[right:10px] [@layer_r18f]:[top:10px] [@layer_r18f]:[background:none] [@layer_r18f]:[border:0] [@layer_r18f]:[color:#eef5fa] [@layer_r18f]:[padding:0] [@layer_r18g]:[&_svg]:[height:21px] [@layer_r18g]:[&_svg]:[width:21px] [@layer_r18h]:[&.ui-selected]:[color:var(--pd-cyan)]",
  "pd-flavor-label":
    "[@layer_r161]:inline-flex [@layer_r161]:items-center [@layer_r161]:[background:#283445] [@layer_r161]:[border-radius:15px] [@layer_r161]:[padding:3px_10px] [@layer_r161]:[font-size:12px] [@layer_r161]:[margin-top:12px] max-[650px]:[@layer_r1d5]:[font-size:13px]",
  "pd-rating":
    "[@layer_r162]:flex [@layer_r162]:flex-wrap [@layer_r162]:items-center [@layer_r162]:[gap:7px] [@layer_r162]:[margin-top:10px] [@layer_r163]:[&>span]:[font-size:14px] [@layer_r163]:[&>span]:[color:#ffca00] [@layer_r163]:[&>span]:[letter-spacing:-1px] [@layer_r163]:[&>span]:[line-height:1.3] [@layer_r164]:[&_button]:[border:0] [@layer_r164]:[&_button]:[background:none] [@layer_r164]:[&_button]:[color:#c6e5f4] [@layer_r164]:[&_button]:[font-size:13px] [@layer_r164]:[&_button]:[padding:0]",
  "pd-price":
    "[@layer_r165]:block [@layer_r165]:[font-size:28px] [@layer_r165]:[line-height:1.3] [@layer_r165]:[color:var(--pd-cyan)] [@layer_r165]:[margin-top:5px] [@layer_r165]:font-bold",
  "pd-offer":
    "[@layer_r166]:inline-flex [@layer_r166]:items-center [@layer_r166]:[gap:11px] [@layer_r166]:[border:1px_solid_#cb96fa] [@layer_r166]:[border-radius:6px] [@layer_r166]:[background:#271f3988] [@layer_r166]:[padding:8px_18px] [@layer_r166]:[margin:10px_0_11px] [@layer_r166]:[font-size:14px] [@layer_r166]:font-medium [@layer_r167]:[&>span]:[font-size:21px] [@layer_r167]:[&>span]:[line-height:1] max-[1000px]:[@layer_r1a4]:[font-size:12px] max-[1000px]:[@layer_r1a4]:[padding:8px_15px] max-[650px]:[@layer_r1d7]:[font-size:14px] max-[650px]:[@layer_r1d7]:[padding:9px_18px] max-[420px]:[@layer_r1fs]:[font-size:13px]",
  "pd-stock":
    "[@layer_r168]:flex [@layer_r168]:items-center [@layer_r168]:[gap:4px] [@layer_r168]:[font-size:14px] [@layer_r169]:[&_strong]:[color:#00eebd] [@layer_r16a]:[&_svg]:[color:#00eebd] [@layer_r16b]:[&_svg]:[height:19px] [@layer_r16b]:[&_svg]:[width:19px] [@layer_r16b]:[&_svg]:[stroke-width:3] max-[1000px]:[@layer_r1a5]:[font-size:12px] max-[650px]:[@layer_r1d6]:[font-size:14px] max-[420px]:[@layer_r1ft]:[font-size:13px]",
  "pd-delivery":
    "[@layer_r16c]:[margin:0] [@layer_r16c]:[border:0] [@layer_r16c]:[padding:0] [@layer_r16d]:[&_legend]:[font-size:15px] [@layer_r16d]:[&_legend]:[color:#8af1f5] [@layer_r16d]:[&_legend]:[letter-spacing:.5px] [@layer_r16d]:[&_legend]:font-semibold [@layer_r16d]:[&_legend]:[padding:0] [@layer_r16d]:[&_legend]:[margin-bottom:12px] max-[1000px]:[@layer_r1a6]:[&_legend]:[font-size:13px] max-[650px]:[@layer_r1d8]:[&_legend]:[font-size:15px]",
  "pd-delivery-options":
    "[@layer_r16e]:grid [@layer_r16e]:[grid-template-columns:1fr_1fr] [@layer_r16e]:[gap:14px] [@layer_r16f]:[&_label]:flex [@layer_r16f]:[&_label]:items-center [@layer_r16f]:[&_label]:[gap:17px] [@layer_r16f]:[&_label]:relative [@layer_r16f]:[&_label]:[border:1px_solid_#485266] [@layer_r16f]:[&_label]:[border-radius:10px] [@layer_r16f]:[&_label]:[background:linear-gradient(125deg,#111c29,#0a1625)] [@layer_r16f]:[&_label]:[padding:17px_15px_14px_17px] [@layer_r16f]:[&_label]:cursor-pointer [@layer_r16f]:[&_label]:[min-height:135px] [@layer_r16g]:[&_label.ui-selected]:[border-color:var(--pd-cyan)] [@layer_r16g]:[&_label.ui-selected]:[box-shadow:inset_0_0_15px_#00e7e822,0_0_13px_#00e7e83a] [@layer_r16h]:[&_input]:appearance-none [@layer_r16h]:[&_input]:[height:24px] [@layer_r16h]:[&_input]:[width:24px] [@layer_r16h]:[&_input]:absolute [@layer_r16h]:[&_input]:[top:50%] [@layer_r16h]:[&_input]:[left:17px] [@layer_r16h]:[&_input]:[margin:0] [@layer_r16h]:[&_input]:[background:#202d3d] [@layer_r16h]:[&_input]:[border:1px_solid_#455567] [@layer_r16h]:[&_input]:[border-radius:50%] [@layer_r16h]:[&_input]:[transform:translateY(-50%)] [@layer_r16h]:[&_input]:cursor-pointer [@layer_r16i]:[&_input:checked]:[top:21px] [@layer_r16i]:[&_input:checked]:[left:13px] [@layer_r16i]:[&_input:checked]:[background:var(--pd-cyan)] [@layer_r16i]:[&_input:checked]:[border-color:var(--pd-cyan)] [@layer_r16i]:[&_input:checked]:[height:23px] [@layer_r16i]:[&_input:checked]:[width:23px] [@layer_r16i]:[&_input:checked]:grid [@layer_r16i]:[&_input:checked]:[place-items:center] [@layer_r16k]:[&_label>div]:[padding-left:43px] [@layer_r16k]:[&_label>div]:flex [@layer_r16k]:[&_label>div]:flex-col [@layer_r16l]:[&_svg]:[width:31px] [@layer_r16l]:[&_svg]:[height:31px] [@layer_r16l]:[&_svg]:[margin-bottom:10px] [@layer_r16l]:[&_svg]:[color:#d7d9ed] [@layer_r16m]:[&_.ui-selected_svg]:[color:var(--pd-cyan)] [@layer_r16n]:[&_strong]:[font-size:13px] [@layer_r16n]:[&_strong]:[line-height:1.4] [@layer_r16n]:[&_strong]:[margin-bottom:4px] [@layer_r16o]:[&_span]:[font-size:11px] [@layer_r16o]:[&_span]:[color:#c0cadd] [@layer_r16o]:[&_span]:[line-height:1.5] [@layer_r16o]:[&_span]:whitespace-nowrap max-[1200px]:[@layer_r19f]:[&_label]:[padding:16px_13px] max-[1200px]:[@layer_r19f]:[&_label]:[gap:12px] max-[1200px]:[@layer_r19g]:[&_label>div]:[padding-left:39px] max-[1200px]:[@layer_r19h]:[&_strong]:[font-size:12px] max-[1200px]:[@layer_r19i]:[&_span]:[font-size:10px] max-[1000px]:[@layer_r1a7]:[gap:12px] max-[1000px]:[@layer_r1a8]:[&_label]:[min-height:126px] max-[1000px]:[@layer_r1a8]:[&_label]:[padding:14px_10px] max-[1000px]:[@layer_r1a9]:[&_label>div]:[padding-left:36px] max-[1000px]:[@layer_r1aa]:[&_input]:[left:12px] max-[1000px]:[@layer_r1aa]:[&_input]:[width:22px] max-[1000px]:[@layer_r1aa]:[&_input]:[height:22px] max-[1000px]:[@layer_r1ab]:[&_input:checked]:[left:10px] max-[1000px]:[@layer_r1ac]:[&_svg]:[width:29px] max-[1000px]:[@layer_r1ac]:[&_svg]:[height:29px] max-[1000px]:[@layer_r1ad]:[&_strong]:[font-size:11px] max-[1000px]:[@layer_r1ae]:[&_span]:[font-size:9px] max-[800px]:[@layer_r1bo]:[&_strong]:[font-size:11px] max-[800px]:[@layer_r1bp]:[&_span]:[font-size:9px] max-[800px]:[@layer_r1bq]:[&_label>div]:[padding-left:28px] max-[800px]:[@layer_r1br]:[&_input]:[height:20px] max-[800px]:[@layer_r1br]:[&_input]:[width:20px] max-[800px]:[@layer_r1br]:[&_input]:[left:10px] max-[650px]:[@layer_r1d9]:[&_label]:[padding:18px_16px] max-[650px]:[@layer_r1d9]:[&_label]:[min-height:138px] max-[650px]:[@layer_r1da]:[&_label>div]:[padding-left:47px] max-[650px]:[@layer_r1db]:[&_input]:[left:19px] max-[650px]:[@layer_r1db]:[&_input]:[width:24px] max-[650px]:[@layer_r1db]:[&_input]:[height:24px] max-[650px]:[@layer_r1dc]:[&_input:checked]:[left:15px] max-[650px]:[@layer_r1dc]:[&_input:checked]:[top:24px] max-[650px]:[@layer_r1dc]:[&_input:checked]:[width:24px] max-[650px]:[@layer_r1dc]:[&_input:checked]:[height:24px] max-[650px]:[@layer_r1dd]:[&_strong]:[font-size:14px] max-[650px]:[@layer_r1de]:[&_span]:[font-size:12px] max-[650px]:[@layer_r1df]:[&_svg]:[height:32px] max-[650px]:[@layer_r1df]:[&_svg]:[width:32px] max-[420px]:[@layer_r1ez]:[gap:12px] max-[420px]:[@layer_r1f0]:[&_label]:[padding:16px_11px] max-[420px]:[@layer_r1f1]:[&_label>div]:[padding-left:36px] max-[420px]:[@layer_r1f2]:[&_input]:[left:12px] max-[420px]:[@layer_r1f2]:[&_input]:[width:22px] max-[420px]:[@layer_r1f2]:[&_input]:[height:22px] max-[420px]:[@layer_r1f3]:[&_input:checked]:[left:10px] max-[420px]:[@layer_r1f3]:[&_input:checked]:[top:23px] max-[420px]:[@layer_r1f3]:[&_input:checked]:[width:22px] max-[420px]:[@layer_r1f3]:[&_input:checked]:[height:22px] max-[420px]:[@layer_r1f4]:[&_strong]:[font-size:12px] max-[420px]:[@layer_r1f5]:[&_span]:[font-size:10px]",
  "pd-delivery-summary":
    "[@layer_r16p]:flex [@layer_r16p]:items-start [@layer_r16p]:[gap:20px] [@layer_r16p]:[border:1px_solid_#445468] [@layer_r16p]:[border-radius:11px] [@layer_r16p]:[background:linear-gradient(125deg,#101d30,#0d1a28)] [@layer_r16p]:[padding:14px_26px] [@layer_r16p]:[margin:15px_0_12px] [@layer_r16q]:[&>svg]:[width:30px] [@layer_r16q]:[&>svg]:[height:30px] [@layer_r16q]:[&>svg]:[color:var(--pd-cyan)] [@layer_r16q]:[&>svg]:[margin-top:6px] [@layer_r16r]:[&_strong]:[font-size:14px] [@layer_r16r]:[&_strong]:font-semibold [@layer_r16s]:[&_p]:[font-size:12px] [@layer_r16s]:[&_p]:[color:#ccd6e8] [@layer_r16s]:[&_p]:[margin-top:4px] max-[1000px]:[@layer_r1af]:[padding:14px_20px] max-[1000px]:[@layer_r1af]:[gap:18px] max-[1000px]:[@layer_r1ag]:[&_p]:[font-size:11px] max-[1000px]:[@layer_r1ah]:[&_strong]:[font-size:12px] max-[650px]:[@layer_r1dg]:[padding:16px_24px] max-[650px]:[@layer_r1dg]:[gap:20px] max-[650px]:[@layer_r1dh]:[&_p]:[font-size:13px] max-[650px]:[@layer_r1di]:[&_strong]:[font-size:14px] max-[420px]:[@layer_r1f6]:[padding:16px_18px] max-[420px]:[@layer_r1f6]:[gap:17px] max-[420px]:[@layer_r1f7]:[&_p]:[font-size:12px]",
  "pd-quantity-label":
    "[@layer_r16t]:block [@layer_r16t]:[font-size:13px] [@layer_r16t]:[margin-bottom:6px] max-[650px]:[@layer_r1dj]:[font-size:14px]",
  "pd-quantity":
    "[@layer_r16u]:flex [@layer_r16u]:[border:1px_solid_#3b4055] [@layer_r16u]:[border-radius:5px] [@layer_r16u]:overflow-hidden [@layer_r16u]:[width:160px] [@layer_r16u]:[height:36px] [@layer_r16u]:[margin-bottom:10px] [@layer_r16u]:[background:#101823] [@layer_r16v]:[&_button]:[width:43px] [@layer_r16v]:[&_button]:shrink-0 [@layer_r16v]:[&_button]:[border:0] [@layer_r16v]:[&_button]:[background:#121e2a] [@layer_r16v]:[&_button]:[color:white] [@layer_r16v]:[&_button]:[font-size:22px] [@layer_r16w]:[&_button:disabled]:[opacity:.4] [@layer_r16w]:[&_button:disabled]:cursor-default [@layer_r16x]:[&_input]:[width:74px] [@layer_r16x]:[&_input]:[min-width:0] [@layer_r16x]:[&_input]:text-center [@layer_r16x]:[&_input]:[border:0] [@layer_r16x]:[&_input]:[background:#060d17] [@layer_r16x]:[&_input]:[color:white] [@layer_r16x]:[&_input]:[font-size:14px] [@layer_r16x]:[&_input]:[appearance:textfield] max-[650px]:[@layer_r1dk]:[height:40px] max-[650px]:[@layer_r1dk]:[margin-bottom:13px]",
  "pd-primary":
    "[@layer_r170]:inline-flex [@layer_r170]:items-center [@layer_r170]:justify-center [@layer_r170]:[gap:12px] [@layer_r170]:[background:linear-gradient(90deg,#00ecc5,#00dfef)] [@layer_r170]:[border:0] [@layer_r170]:[color:#00282c] [@layer_r170]:[border-radius:5px] [@layer_r170]:[padding:10px_23px] [@layer_r170]:[font-size:13px] [@layer_r170]:font-semibold [@layer_r170]:[box-shadow:0_0_19px_#00e7e844]",
  "pd-add":
    "[@layer_r171]:[width:100%] [@layer_r171]:[padding:11px] [@layer_r171]:[font-size:15px] [@layer_r171]:[letter-spacing:1px] [@layer_r172]:[&_svg]:[height:20px] [@layer_r172]:[&_svg]:[width:20px] [@layer_r172]:[&_svg]:[stroke-width:2] max-[650px]:[@layer_r1dl]:[padding:12px] max-[650px]:[@layer_r1dl]:[font-size:15px]",
  "pd-buy":
    "[@layer_r173]:[width:100%] [@layer_r173]:[border:1px_solid_var(--pd-cyan)] [@layer_r173]:[border-radius:5px] [@layer_r173]:[background:#020d19] [@layer_r173]:[color:var(--pd-cyan)] [@layer_r173]:[font-size:14px] [@layer_r173]:font-semibold [@layer_r173]:[letter-spacing:.6px] [@layer_r173]:[padding:8px] [@layer_r173]:[margin-top:12px] [@layer_r174]:[&:hover]:[background:#062c38] max-[650px]:[@layer_r1dm]:[padding:10px] max-[650px]:[@layer_r1dm]:[font-size:14px]",
  "pd-status":
    "[@layer_r175]:[&:empty]:hidden [@layer_r176]:[color:#9df0ed] [@layer_r176]:[font-size:12px] [@layer_r176]:[border-left:2px_solid_var(--pd-cyan)] [@layer_r176]:[padding-left:10px]",
  "pd-trust":
    "[@layer_r177]:flex [@layer_r177]:justify-between [@layer_r177]:[gap:13px] [@layer_r177]:[padding:24px_0_8px] [@layer_r178]:[&>div]:flex [@layer_r178]:[&>div]:items-center [@layer_r178]:[&>div]:[gap:10px] [@layer_r179]:[&_svg]:[width:29px] [@layer_r179]:[&_svg]:[height:29px] [@layer_r179]:[&_svg]:[color:#e6eafb] [@layer_r17a]:[&_strong]:block [@layer_r17a]:[&_strong]:[font-size:10px] [@layer_r17a]:[&_strong]:font-medium [@layer_r17a]:[&_strong]:whitespace-nowrap [@layer_r17b]:[&_small]:block [@layer_r17b]:[&_small]:[font-size:10px] [@layer_r17b]:[&_small]:font-medium [@layer_r17b]:[&_small]:whitespace-nowrap [@layer_r17c]:[&_small]:[font-size:9px] [@layer_r17c]:[&_small]:[color:#c4cce4] [@layer_r17c]:[&_small]:[margin-top:3px] max-[1200px]:[@layer_r19j]:[gap:10px] max-[1200px]:[@layer_r19k]:[&>div]:[gap:8px] max-[1200px]:[@layer_r19l]:[&_strong]:[font-size:9px] max-[1200px]:[@layer_r19m]:[&_small]:[font-size:8px] max-[1000px]:[@layer_r1ai]:[&_svg]:[width:26px] max-[1000px]:[@layer_r1ai]:[&_svg]:[height:26px] max-[1000px]:[@layer_r1aj]:[gap:9px] max-[1000px]:[@layer_r1ak]:[&>div]:[gap:7px] max-[1000px]:[@layer_r1al]:[&_strong]:[font-size:8px] max-[1000px]:[@layer_r1am]:[&_small]:[font-size:7px] max-[800px]:[@layer_r1bs]:flex-wrap max-[800px]:[@layer_r1bs]:[gap:17px] max-[800px]:[@layer_r1bt]:[&_strong]:[font-size:9px] max-[800px]:[@layer_r1bu]:[&_small]:[font-size:8px] max-[650px]:[@layer_r1dn]:justify-between max-[650px]:[@layer_r1dn]:flex-nowrap max-[650px]:[@layer_r1dn]:[gap:10px] max-[650px]:[@layer_r1dn]:[padding-top:22px] max-[650px]:[@layer_r1do]:[&_svg]:[height:29px] max-[650px]:[@layer_r1do]:[&_svg]:[width:29px] max-[650px]:[@layer_r1dp]:[&_strong]:[font-size:10px] max-[650px]:[@layer_r1dq]:[&_small]:[font-size:8px] max-[420px]:[@layer_r1f8]:[gap:8px] max-[420px]:[@layer_r1f9]:[&>div]:[gap:6px] max-[420px]:[@layer_r1fa]:[&_svg]:[height:25px] max-[420px]:[@layer_r1fa]:[&_svg]:[width:25px] max-[420px]:[@layer_r1fb]:[&_strong]:[font-size:8px] max-[420px]:[@layer_r1fc]:[&_small]:[font-size:7px]",
  "pd-details-section":
    "[@layer_r17d]:[background:linear-gradient(120deg,#07172566,#040c1688)] [@layer_r17d]:[padding:20px_0_16px]",
  "pd-tabs":
    "[@layer_r17e]:flex [@layer_r17e]:[gap:10px] [@layer_r17e]:[scroll-margin-top:20px] [@layer_r17e]:[margin-bottom:15px] [@layer_r17f]:[&_button]:[border:1px_solid_#1f2e43] [@layer_r17f]:[&_button]:[background:#050e1a] [@layer_r17f]:[&_button]:[color:#e2e6f5] [@layer_r17f]:[&_button]:[padding:14px_25px] [@layer_r17f]:[&_button]:[min-width:0] [@layer_r17f]:[&_button]:[flex:1] [@layer_r17f]:[&_button]:[font-size:12px] [@layer_r17f]:[&_button]:whitespace-nowrap [@layer_r17g]:[&_.ui-selected]:[border-color:var(--pd-cyan)] [@layer_r17g]:[&_.ui-selected]:[color:var(--pd-cyan)] [@layer_r17g]:[&_.ui-selected]:[box-shadow:inset_0_0_15px_#00e7e827,0_0_9px_#00e7e821] max-[1000px]:[@layer_r1ar]:[&_button]:[padding:12px_20px] max-[1000px]:[@layer_r1ar]:[&_button]:[font-size:11px] max-[800px]:[@layer_r1cc]:[gap:8px] max-[800px]:[@layer_r1cd]:[&_button]:[padding:12px_8px] max-[800px]:[@layer_r1cd]:[&_button]:[font-size:10px] max-[650px]:[@layer_r1dr]:[overflow-x:auto] max-[650px]:[@layer_r1dr]:[gap:9px] max-[650px]:[@layer_r1dr]:[padding-bottom:5px] max-[650px]:[@layer_r1ds]:[&_button]:[flex:0_0_auto] max-[650px]:[@layer_r1ds]:[&_button]:[padding:12px_19px] max-[650px]:[@layer_r1ds]:[&_button]:[font-size:11px] max-[650px]:[@layer_r1ds]:[&_button]:[min-width:135px]",
  "pd-detail-panel":
    "[@layer_r17h]:grid [@layer_r17h]:[grid-template-columns:1.6fr_1fr] [@layer_r17h]:[border:1px_solid_#354158] [@layer_r17h]:[border-radius:9px] [@layer_r17h]:overflow-hidden [@layer_r17h]:[background:#040e18] [@layer_r17h]:[min-height:355px] max-[800px]:[@layer_r1bv]:[grid-template-columns:1.5fr_1fr] max-[650px]:[@layer_r1dt]:[grid-template-columns:1fr]",
  "pd-detail-copy":
    "[@layer_r17i]:[padding:20px_34px] [@layer_r17j]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r17j]:[&_h2]:[font-size:21px] [@layer_r17j]:[&_h2]:[line-height:1.2] [@layer_r17j]:[&_h2]:font-semibold [@layer_r17j]:[&_h2]:[margin-bottom:15px] [@layer_r17k]:[&_p]:[font-size:14px] [@layer_r17k]:[&_p]:[color:#d6deed] [@layer_r17k]:[&_p]:[line-height:1.45] [@layer_r17k]:[&_p]:[margin-bottom:13px] [@layer_r17l]:[&_ul]:list-none [@layer_r17l]:[&_ul]:[padding:0] [@layer_r17l]:[&_ul]:[margin:18px_0_0] [@layer_r17l]:[&_ul]:flex [@layer_r17l]:[&_ul]:flex-col [@layer_r17l]:[&_ul]:[gap:8px] [@layer_r17m]:[&_li]:flex [@layer_r17m]:[&_li]:items-center [@layer_r17m]:[&_li]:[gap:12px] [@layer_r17m]:[&_li]:[color:#d3dcea] [@layer_r17m]:[&_li]:[font-size:13px] [@layer_r17n]:[&_li_svg]:[color:#00eaba] [@layer_r17n]:[&_li_svg]:[stroke-width:3] [@layer_r17n]:[&_li_svg]:[height:18px] [@layer_r17n]:[&_li_svg]:[width:18px] max-[1200px]:[@layer_r19q]:[padding:20px_30px] max-[1200px]:[@layer_r19r]:[&_p]:[font-size:13px] max-[1000px]:[@layer_r1as]:[padding:20px_26px] max-[1000px]:[@layer_r1at]:[&_h2]:[font-size:19px] max-[1000px]:[@layer_r1au]:[&_p]:[font-size:12px] max-[1000px]:[@layer_r1av]:[&_li]:[font-size:12px] max-[800px]:[@layer_r1bw]:[padding:20px] max-[800px]:[@layer_r1bx]:[&_h2]:[font-size:19px] max-[800px]:[@layer_r1by]:[&_p]:[font-size:13px] max-[800px]:[@layer_r1bz]:[&_li]:[font-size:12px] max-[650px]:[@layer_r1du]:[padding:23px] max-[650px]:[@layer_r1dv]:[&_h2]:[font-size:22px] max-[650px]:[@layer_r1dw]:[&_p]:[font-size:14px] max-[650px]:[@layer_r1dx]:[&_li]:[font-size:13px] max-[420px]:[@layer_r1fd]:[padding:20px] max-[420px]:[@layer_r1fe]:[&_h2]:[font-size:20px] max-[420px]:[@layer_r1ff]:[&_p]:[font-size:13px] max-[420px]:[@layer_r1fg]:[&_li]:[font-size:12px] max-[420px]:[@layer_r1fg]:[&_li]:[gap:10px]",
  "pd-detail-art":
    "[@layer_r17o]:relative [@layer_r17o]:[min-height:355px] [@layer_r17o]:[background:radial-gradient(ellipse_at_20%_90%,#135b9945,transparent_60%),radial-gradient(ellipse_at_70%_10%,#3647834a,transparent_70%),#040d17] max-[800px]:[@layer_r1c0]:[min-height:390px] max-[650px]:[@layer_r1dy]:[min-height:270px] max-[650px]:[@layer_r1dz]:[&_.ui-pd-placeholder]:[right:80px]",
  "pd-script":
    "[@layer_r17p]:absolute [@layer_r17p]:[top:12%] [@layer_r17p]:[left:6%] [@layer_r17p]:[font-family:'Caveat',cursive] [@layer_r17p]:[font-size:48px] [@layer_r17p]:[line-height:1] [@layer_r17p]:[transform:rotate(-12deg)] [@layer_r17p]:[color:#d6dce8] max-[800px]:[@layer_r1c1]:[font-size:42px] max-[650px]:[@layer_r1e2]:[left:9%] max-[650px]:[@layer_r1e2]:[top:10%] max-[650px]:[@layer_r1e2]:[font-size:44px]",
  "pd-detail-badges":
    "[@layer_r17q]:absolute [@layer_r17q]:[bottom:22px] [@layer_r17q]:[right:15px] [@layer_r17q]:flex [@layer_r17q]:flex-col [@layer_r17q]:[gap:8px] [@layer_r17r]:[&>div]:flex [@layer_r17r]:[&>div]:items-center [@layer_r17r]:[&>div]:[gap:12px] [@layer_r17r]:[&>div]:[border:1px_solid_#566272] [@layer_r17r]:[&>div]:[border-radius:7px] [@layer_r17r]:[&>div]:[background:#020a109c] [@layer_r17r]:[&>div]:[padding:7px_12px] [@layer_r17r]:[&>div]:[min-width:125px] [@layer_r17s]:[&_svg]:[color:var(--pd-cyan)] [@layer_r17s]:[&_svg]:[height:29px] [@layer_r17s]:[&_svg]:[width:29px] [@layer_r17t]:[&_span]:flex [@layer_r17t]:[&_span]:flex-col [@layer_r17t]:[&_span]:[line-height:1.1] [@layer_r17t]:[&_span]:[font-size:10px] [@layer_r17u]:[&_strong]:[font-size:19px] [@layer_r17u]:[&_strong]:font-bold max-[800px]:[@layer_r1c2]:[right:10px] max-[800px]:[@layer_r1c2]:[bottom:15px] max-[800px]:[@layer_r1c3]:[&>div]:[padding:6px_10px] max-[800px]:[@layer_r1c3]:[&>div]:[min-width:115px] max-[650px]:[@layer_r1e0]:[bottom:14px] max-[650px]:[@layer_r1e0]:[right:16px] max-[650px]:[@layer_r1e1]:[&>div]:[padding:7px_13px]",
  "pd-specs":
    "[@layer_r17v]:[margin:0] [@layer_r17w]:[&>div]:flex [@layer_r17w]:[&>div]:justify-between [@layer_r17w]:[&>div]:[gap:20px] [@layer_r17w]:[&>div]:[border-bottom:1px_solid_#213145] [@layer_r17w]:[&>div]:[padding:10px_0] [@layer_r17w]:[&>div]:[font-size:14px] [@layer_r17w]:[&>div]:[color:#cddbec] [@layer_r17x]:[&_dt]:font-semibold [@layer_r17y]:[&_dd]:[margin:0] [@layer_r17y]:[&_dd]:text-right",
  "pd-related":
    "[@layer_r17z]:[padding:18px_0_28px] max-[650px]:[@layer_r1e5]:[padding-top:25px] max-[650px]:[@layer_r1e5]:[padding-bottom:28px]",
  "pd-section-heading":
    "[@layer_r180]:flex [@layer_r180]:items-center [@layer_r180]:justify-between [@layer_r180]:[margin-bottom:11px] [@layer_r181]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r181]:[&_h2]:[letter-spacing:1px] [@layer_r181]:[&_h2]:[font-size:29px] [@layer_r181]:[&_h2]:[background:linear-gradient(90deg,#d484f0,#a7a0f3_40%,#00efd7)] [@layer_r181]:[&_h2]:[background-clip:text] [@layer_r181]:[&_h2]:[color:transparent] [@layer_r181]:[&_h2]:font-bold [@layer_r183]:[&>a]:flex [@layer_r183]:[&>a]:items-center [@layer_r183]:[&>a]:[gap:10px] [@layer_r183]:[&>a]:[color:var(--pd-cyan)] [@layer_r183]:[&>a]:[font-size:13px] [@layer_r183]:[&>a]:font-medium [@layer_r184]:[&>a_svg]:[height:18px] [@layer_r184]:[&>a_svg]:[width:18px] max-[800px]:[@layer_r1cb]:[&_h2]:[font-size:27px] max-[650px]:[@layer_r1e7]:[&_h2]:[font-size:28px] max-[420px]:[@layer_r1fo]:[&_h2]:[font-size:25px] max-[420px]:[@layer_r1fp]:[&>a]:[font-size:12px]",
  "pd-review-inner":
    "[@layer_r182]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r182]:[&_h2]:[letter-spacing:1px] [@layer_r182]:[&_h2]:[font-size:29px] [@layer_r182]:[&_h2]:[background:linear-gradient(90deg,#d484f0,#a7a0f3_40%,#00efd7)] [@layer_r182]:[&_h2]:[background-clip:text] [@layer_r182]:[&_h2]:[color:transparent] [@layer_r182]:[&_h2]:font-bold [@layer_r18q]:grid [@layer_r18q]:[grid-template-columns:1fr_1.3fr] [@layer_r18q]:[gap:30px] [@layer_r18q]:[align-items:start] [@layer_r18r]:[&>div]:flex [@layer_r18r]:[&>div]:flex-col [@layer_r18r]:[&>div]:items-start [@layer_r18r]:[&>div]:[padding-top:14px] [@layer_r18r]:[&>div]:[gap:13px] [@layer_r18s]:[&_p]:[color:#a0f1ed] [@layer_r18s]:[&_p]:[font-size:14px] [@layer_r18t]:[&_.ui-pd-primary]:[font-size:12px] [@layer_r18t]:[&_.ui-pd-primary]:[padding:8px_25px] [@layer_r18t]:[&_.ui-pd-primary]:[margin-left:20px] max-[800px]:[@layer_r1ca]:[&_h2]:[font-size:27px] max-[650px]:[@layer_r1e8]:[grid-template-columns:1fr] max-[650px]:[@layer_r1e8]:[gap:5px] max-[650px]:[@layer_r1e9]:[&>div]:items-center max-[650px]:[@layer_r1e9]:[&>div]:[padding-top:10px] max-[650px]:[@layer_r1ea]:[&_.ui-pd-primary]:[margin-left:0]",
  "pd-related-grid":
    "[@layer_r185]:grid [@layer_r185]:[grid-template-columns:repeat(5,minmax(0,1fr))] [@layer_r185]:[gap:20px] [@layer_r186]:[&_article]:[border:1px_solid_#5d546d] [@layer_r186]:[&_article]:[border-radius:8px] [@layer_r186]:[&_article]:overflow-hidden [@layer_r186]:[&_article]:[background:#050d17] max-[1200px]:[@layer_r19n]:[gap:18px] max-[1000px]:[@layer_r1aw]:[gap:17px] max-[800px]:[@layer_r1c4]:[grid-template-columns:repeat(3,1fr)] max-[800px]:[@layer_r1c4]:[gap:18px] max-[650px]:[@layer_r1e3]:[grid-template-columns:repeat(2,minmax(0,1fr))] max-[650px]:[@layer_r1e3]:[gap:18px] max-[420px]:[@layer_r1fh]:[gap:14px]",
  "pd-related-image":
    "[@layer_r187]:[aspect-ratio:1.4] [@layer_r187]:relative [@layer_r187]:[background:radial-gradient(ellipse,#0d6d9570,#101726_70%)] [@layer_r188]:[&_img]:[height:100%] [@layer_r188]:[&_img]:[width:100%] [@layer_r188]:[&_img]:[object-fit:cover] [@layer_r18d]:[&_.ui-pd-placeholder_svg]:[width:28px] [@layer_r18d]:[&_.ui-pd-placeholder_svg]:[height:28px] [@layer_r18e]:[&_.ui-pd-placeholder>span]:[font-size:10px] max-[650px]:[@layer_r1e6]:[aspect-ratio:1.4]",
  "pd-color-purple":
    "[@layer_r189]:[background:radial-gradient(ellipse,#76399270,#161123_70%)]",
  "pd-color-red":
    "[@layer_r18a]:[background:radial-gradient(ellipse,#aa333770,#1c0f18_70%)]",
  "pd-color-orange":
    "[@layer_r18b]:[background:radial-gradient(ellipse,#a26b1a70,#20170d_70%)]",
  "pd-color-pink":
    "[@layer_r18c]:[background:radial-gradient(ellipse,#a9338270,#101b29_70%)]",
  "pd-related-copy":
    "[@layer_r18i]:[padding:10px_12px] [@layer_r18j]:[&_h3]:[font-size:13px] [@layer_r18j]:[&_h3]:[line-height:1.3] [@layer_r18j]:[&_h3]:font-semibold [@layer_r18j]:[&_h3]:[min-height:34px] [@layer_r18m]:[&>strong]:block [@layer_r18m]:[&>strong]:[color:var(--pd-cyan)] [@layer_r18m]:[&>strong]:[font-size:19px] [@layer_r18m]:[&>strong]:[line-height:1.3] [@layer_r18n]:[&>button]:[width:100%] [@layer_r18n]:[&>button]:flex [@layer_r18n]:[&>button]:items-center [@layer_r18n]:[&>button]:justify-center [@layer_r18n]:[&>button]:[gap:8px] [@layer_r18n]:[&>button]:[border:1px_solid_#00bacd] [@layer_r18n]:[&>button]:[background:#00101b] [@layer_r18n]:[&>button]:[color:var(--pd-cyan)] [@layer_r18n]:[&>button]:[border-radius:4px] [@layer_r18n]:[&>button]:[padding:7px] [@layer_r18n]:[&>button]:[font-size:12px] [@layer_r18n]:[&>button]:[margin-top:5px] [@layer_r18o]:[&>button_svg]:[width:16px] [@layer_r18o]:[&>button_svg]:[height:16px] max-[1200px]:[@layer_r19o]:[padding:10px] max-[1200px]:[@layer_r19p]:[&_h3]:[font-size:12px] max-[1000px]:[@layer_r1ax]:[padding:9px] max-[1000px]:[@layer_r1ay]:[&_h3]:[font-size:11px] max-[1000px]:[@layer_r1ay]:[&_h3]:[min-height:34px] max-[1000px]:[@layer_r1b1]:[&>strong]:[font-size:17px] max-[1000px]:[@layer_r1b2]:[&>button]:[font-size:11px] max-[800px]:[@layer_r1c5]:[&_h3]:[font-size:13px] max-[800px]:[@layer_r1c7]:[&>strong]:[font-size:19px] max-[800px]:[@layer_r1c8]:[&>button]:[font-size:12px] max-[650px]:[@layer_r1e4]:[&_h3]:[font-size:13px] max-[420px]:[@layer_r1fi]:[padding:9px] max-[420px]:[@layer_r1fj]:[&_h3]:[font-size:11px] max-[420px]:[@layer_r1fj]:[&_h3]:[min-height:40px] max-[420px]:[@layer_r1fm]:[&>strong]:[font-size:17px] max-[420px]:[@layer_r1fn]:[&>button]:[font-size:11px] max-[420px]:[@layer_r1fn]:[&>button]:[padding:7px_4px]",
  "pd-related-rating":
    "[@layer_r18k]:[color:#ffce12] [@layer_r18k]:[font-size:18px] [@layer_r18k]:[line-height:1.3] [@layer_r18k]:whitespace-nowrap [@layer_r18l]:[&_small]:[color:#dae2ec] [@layer_r18l]:[&_small]:[font-size:11px] max-[1200px]:[@layer_r19s]:[font-size:17px] max-[1000px]:[@layer_r1az]:[font-size:16px] max-[1000px]:[@layer_r1b0]:[&_small]:[font-size:10px] max-[800px]:[@layer_r1c6]:[font-size:18px] max-[420px]:[@layer_r1fk]:[font-size:16px] max-[420px]:[@layer_r1fl]:[&_small]:[font-size:10px]",
  "pd-reviews":
    "[@layer_r18p]:[padding:25px_0_30px] [@layer_r18p]:[background:radial-gradient(ellipse_at_0_50%,#4224563b,transparent_60%),linear-gradient(100deg,#130d23,#041727)] [@layer_r18p]:[min-height:135px] max-[650px]:[@layer_r1eb]:[padding-block:25px_30px]",
  "pd-dialog":
    "[@layer_r18u]:[width:min(600px,90vw)] [@layer_r18u]:[max-height:85vh] [@layer_r18u]:overflow-auto [@layer_r18u]:[background:linear-gradient(125deg,#11172b,#061b28)] [@layer_r18u]:[color:#eef7fd] [@layer_r18u]:[border:1px_solid_#048898] [@layer_r18u]:[border-radius:12px] [@layer_r18u]:[padding:30px] [@layer_r18u]:[font-family:'Barlow',sans-serif] [@layer_r18u]:[box-shadow:0_20px_75px_#0008] [@layer_r18w]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r18w]:[&_h2]:[font-size:30px] [@layer_r18w]:[&_h2]:[margin:0_25px_20px_0] [@layer_r18x]:[&_p]:[font-size:15px] [@layer_r18x]:[&_p]:[color:#c4dbea] max-[650px]:[@layer_r1ec]:[padding:28px_23px]",
  "pd-dialog-close":
    "[@layer_r18y]:absolute [@layer_r18y]:[top:10px] [@layer_r18y]:[right:10px] [@layer_r18y]:[border:0] [@layer_r18y]:[background:none] [@layer_r18y]:[color:white] [@layer_r18y]:[padding:5px] [@layer_r18y]:flex [@layer_r18z]:[&_svg]:[height:22px] [@layer_r18z]:[&_svg]:[width:22px]",
  "pd-zoom-placeholder":
    "[@layer_r190]:relative [@layer_r190]:[min-height:350px] [@layer_r190]:[border:1px_solid_#2f4d66] [@layer_r190]:[border-radius:8px] [@layer_r190]:[background:#091928] [@layer_r191]:[&_img]:[width:100%] [@layer_r191]:[&_img]:[height:auto] max-[650px]:[@layer_r1ed]:[min-height:300px]",
  "pd-review-form":
    "[@layer_r192]:flex [@layer_r192]:flex-col [@layer_r192]:[gap:16px] [@layer_r193]:[&_label]:flex [@layer_r193]:[&_label]:flex-col [@layer_r193]:[&_label]:[gap:7px] [@layer_r193]:[&_label]:[font-size:14px] [@layer_r194]:[&_input]:[border:1px_solid_#345672] [@layer_r194]:[&_input]:[background:#051522] [@layer_r194]:[&_input]:[color:white] [@layer_r194]:[&_input]:[border-radius:5px] [@layer_r194]:[&_input]:[padding:10px] [@layer_r194]:[&_input]:[font:inherit] [@layer_r195]:[&_textarea]:[border:1px_solid_#345672] [@layer_r195]:[&_textarea]:[background:#051522] [@layer_r195]:[&_textarea]:[color:white] [@layer_r195]:[&_textarea]:[border-radius:5px] [@layer_r195]:[&_textarea]:[padding:10px] [@layer_r195]:[&_textarea]:[font:inherit] [@layer_r196]:[&_select]:[border:1px_solid_#345672] [@layer_r196]:[&_select]:[background:#051522] [@layer_r196]:[&_select]:[color:white] [@layer_r196]:[&_select]:[border-radius:5px] [@layer_r196]:[&_select]:[padding:10px] [@layer_r196]:[&_select]:[font:inherit] [@layer_r197]:[&_textarea]:[min-height:130px] [@layer_r197]:[&_textarea]:[resize:vertical] [@layer_r198]:[&_.ui-pd-primary]:[align-self:flex-start] [@layer_r199]:[&_small]:[color:#a9c8d9] [@layer_r199]:[&_small]:[font-size:12px]",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}

const tabs = [
  "DESCRIPTION",
  "HOW TO USE",
  "BENEFITS OF USE",
  "SPECIFICATIONS",
];
function Icon({ name, ...props }) {
  const paths = {
    arrow: "M5 12h14m-5-5 5 5-5 5",
    chevron: "m9 5 7 7-7 7",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    store: "M3 10v12h18V10M2 3h20l1 7H1l1-7m5 0-1 7m6-7v7m5-7 1 7M9 22v-7h6v7",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    headset: "M3 14v-3a9 9 0 0 1 18 0v3M3 12h4v8H3zM17 12h4v8h-4z",
    box: "M3 7l9-5 9 5v10l-9 5-9-5V7m0 0 9 5 9-5m-9 5v10",
    menu: "M3 6h18M3 12h18M3 18h18",
    camera: "M2 6h5l2-3h6l2 3h5v15H2V6M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    zoom: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M10 6v8M6 10h8",
    play: "M3 3h18v18H3zM10 7l7 5-7 5V7",
    expand: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    drop: "M12 2s-7 9-7 14a7 7 0 0 0 14 0c0-5-7-14-7-14M8 14c-1 4 1 5 3 5",
    mode: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 14l5-7-1 6-4 1",
    badge:
      "M12 2l3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1 3-2m-5 10 3 3 7-7",
    check: "m4 12 5 5L20 6",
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
function Placeholder({ label }) {
  return (
    <div className={tw("pd-placeholder")}>
      <Icon name="image" />
      <span>{label}</span>
    </div>
  );
}
export default function Product() {
  useWebsiteContent("product-page");
  

  const navigate = useNavigate();
  const { slug } = useParams();
  const { products, loading, error, retry } = useCatalog();
  const baseProduct = slug ? products.find(item => item.handle === slug || String(item.id) === slug) : products[0];
  const [variantState,setVariantState]=useState({productId:null,items:[],loaded:false,error:''});
  const [chosenVariant,setChosenVariant]=useState('');
  useEffect(()=>{
    if(!baseProduct?.id)return;
    const controller=new AbortController();
    fetch(`${API_BASE_URL}/product/${encodeURIComponent(baseProduct.id)}/variants`,{signal:controller.signal}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error('Unable to load product options');if(!controller.signal.aborted)setVariantState({productId:baseProduct.id,items:data.variants||[],loaded:true,error:''});}).catch(error=>{if(!controller.signal.aborted)setVariantState({productId:baseProduct.id,items:[],loaded:false,error:error.message});});
    return()=>controller.abort();
  },[baseProduct?.id]);
  const variants=variantState.productId===baseProduct?.id?variantState.items:[];
  const variantReady=variantState.productId===baseProduct?.id&&variantState.loaded;
  const selectedVariant=variants.find(v=>String(v.id)===chosenVariant);
  const product=selectedVariant?{...baseProduct,price:Number(selectedVariant.selling_price),stock:selectedVariant.quantity==null?baseProduct.stock:Math.min(baseProduct.stock??Infinity,Number(selectedVariant.quantity)),inStock:baseProduct.inStock&&selectedVariant.available!==false&&(selectedVariant.quantity==null||Number(selectedVariant.quantity)>0)}:baseProduct;
  const variantMissing=!variantReady||(variants.length>0&&!selectedVariant);
  const gallery = product?.images.length ? product.images.map(image => ({ image, label: product.name })) : [{ image: null, label: "No product image available" }];
  const features = (Array.isArray(product?.benefits) ? product.benefits : []).map(text => ["check", text, ""]);
  const related = products.filter(item => item.id !== product?.id).slice(0, 5);
  const [selectedImageIndex, setImageIndex] = useState(0);
  const imageIndex = selectedImageIndex % gallery.length;
  const [delivery, setDelivery] = useState(pickupOnly ? "pickup" : "home");
  const [deliveryOptions,setDeliveryOptions]=useState(null);
  useEffect(()=>{const controller=new AbortController();fetch(`${API_BASE_URL}/orders/fulfillment-options`,{signal:controller.signal}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error();if(!controller.signal.aborted){setDeliveryOptions(data);setDelivery(current=>data[current==='home'?'homeEnabled':current==='local'?'localEnabled':'pickupEnabled']?current:data.pickupEnabled?'pickup':data.homeEnabled?'home':'local');}}).catch(()=>{});return()=>controller.abort();},[]);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState(0);
  const { wishlistIds: wishlist, count: cartCount, busy: shoppingBusy } = useShopping();
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null);
  const productReviews = useProductReviews(product?.id);
  const dialog = useRef(null);
  const tabButtons = useRef([]);
  useEffect(() => {
    if (modal && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [modal]);
  async function addToCart(count = quantity) {
    try { await addCart(product.id, count, selectedVariant?.id || 0); setStatus(`${count} item(s) added to your cart.`); }
    catch (error) { setStatus(error.message); }
  }
  function toggleWish(id) { toggleWishlist(id); }
  function changeTab(event, index) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    setTab(next);
    tabButtons.current[next].focus();
  }
  if (loading) return <div className={tw("pd-page")} role="status">{cmsText("product-page", "general.text-1")}</div>;
  if (error) return <div className={tw("pd-page")} role="alert">{error} <button onClick={retry}>{cmsText("product-page", "general.text-2")}</button></div>;
  if (!product) return <div className={tw("pd-page")}><h1>{cmsText("product-page", "general.text-3")}</h1><Link to={cmsText("product-page", "general.url-4")}>{cmsText("product-page", "general.text-5")}</Link></div>;
  return (
    <div className={tw("pd-page")}>
      <StoreHeader cartCount={cartCount} />
      <div className={tw("pd-container")}>
        <nav className={tw("pd-breadcrumb")} aria-label="Breadcrumb">
          <Link to={cmsText("product-page", "general.url-6")}>{cmsText("product-page", "general.text-7")}</Link>
          <span>›</span>
          <Link to={cmsText("product-page", "general.url-8")}>{cmsText("product-page", "general.text-9")}</Link>
          <span>›</span>
          <span>{cmsText("product-page", "general.text-10")}</span>
        </nav>
        <section
          className={tw("pd-product-layout")}
          aria-label="Product details"
         hidden={cmsHidden("product-page", "pd-product-layout")}>
          <div className={tw("pd-visuals")}>
            <div className={tw("pd-gallery")}>
              <div className={tw("pd-thumbnails")}>
                {gallery.map((item, index) => (
                  <button
                    key={item.label}
                    className={tw(imageIndex === index ? "selected" : "")}
                    aria-label={`Show ${item.label}`}
                    aria-pressed={imageIndex === index}
                    onClick={() => {
                      setImageIndex(index);
                      if (item.video) setModal("video");
                    }}
                  >
                    {item.image ? (
                      <img src={item.image} alt="" />
                    ) : (
                      <Icon name={item.video ? "play" : "image"} />
                    )}
                  </button>
                ))}
                <button
                  className={tw("pd-more-images")}
                  aria-label="Next product image"
                  onClick={() =>
                    setImageIndex((imageIndex + 1) % gallery.length)
                  }
                >
                  <Icon name="chevron" />
                </button>
              </div>
              <div className={tw("pd-main-image")}>
                {gallery[imageIndex].image ? (
                  <img
                    src={gallery[imageIndex].image}
                    alt={gallery[imageIndex].label}
                  />
                ) : (
                  <Placeholder label={gallery[imageIndex].label} />
                )}
                {product.image_text && <span className="absolute right-[5%] top-[4%] max-w-[60%] break-words rounded-xl border border-solid border-[#00e7e8] bg-[#020c18]/80 px-4 py-3 text-center text-sm font-semibold text-[#00e7e8]">{product.image_text}</span>}
                <button
                  className={tw("pd-image-prev")}
                  aria-label="Previous image"
                  onClick={() =>
                    setImageIndex(
                      (imageIndex + gallery.length - 1) % gallery.length,
                    )
                  }
                >
                  <Icon name="chevron" />
                </button>
                <button
                  className={tw("pd-image-next")}
                  aria-label="Next image"
                  onClick={() =>
                    setImageIndex((imageIndex + 1) % gallery.length)
                  }
                >
                  <Icon name="chevron" />
                </button>
                <button
                  className={tw("pd-expand")}
                  aria-label="Enlarge product image"
                  onClick={() => setModal("zoom")}
                >
                  <Icon name="expand" />
                </button>
              </div>
            </div>
            <div className={tw("pd-gallery-tools")}>
              <span>
                <Icon name="camera" />{cmsText("product-page", "pd-product-layout.text-1")}</span>
              <button onClick={() => setModal("zoom")}>
                <Icon name="zoom" />{cmsText("product-page", "pd-product-layout.text-2")}</button>
              <button onClick={() => setModal("video")}>
                <Icon name="play" />{cmsText("product-page", "pd-product-layout.text-3")}</button>
            </div>
            <div className={tw("pd-feature-strip")}>
              {features.map(([icon, title, text]) => (
                <div key={title}>
                  <Icon name={icon} />
                  <strong>{title}</strong>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div className={tw("pd-purchase")}>
            <span className={tw("pd-best-seller")}>{cmsText("product-page", "pd-product-layout.text-4")}</span>
            <div className={tw("pd-title-row")}>
              <h1>
                {product.name}
                <br />
                <span>{product.variant}</span>
                {product.product_flag && <small className="block mt-3 text-sm text-[#57dfd8]">{product.product_flag}</small>}
              </h1>
              <button
                className={tw(
                  `pd-wish ${wishlist.includes(product.id) ? "selected" : ""}`,
                )}
                aria-label="Save product to wishlist"
                aria-pressed={wishlist.includes(product.id)}
                onClick={() => toggleWish(product.id)}
              >
                <Icon name="heart" />
              </button>
            </div>
            {product.variant && <span className={tw("pd-flavor-label")}>{product.variant}</span>}
            <div className={tw("pd-rating")}>
              <span aria-label={`${productReviews.average.toFixed(1)} out of 5 stars`}>{productReviews.total ? `${productReviews.average.toFixed(1)} / 5 (${productReviews.total} reviews)` : 'No ratings yet'}</span>
              <button
                onClick={() => setModal("review")}
              >{cmsText("product-page", "pd-product-layout.text-5")}</button>
            </div>
            {product.oldPrice && <del className="text-sm text-[#9bb3c9]">${product.oldPrice.toFixed(2)}</del>}
            <strong className={tw("pd-price")}>
              ${product.price.toFixed(2)}
            </strong>
            <p className={tw("pd-stock")}>
              <Icon name="check" />
              <strong>{product.inStock ? "In Stock" : "Out of Stock"}</strong> {product.stock != null && `(${product.stock} available)`}
            </p>
            <fieldset className={tw("pd-delivery")}>
              <legend>{pickupOnly ? "Store pickup" : cmsText("product-page", "pd-product-layout.text-6")}</legend>
              {pickupOnly ? <div className="my-4 flex items-start gap-4 rounded-2xl border border-[#2d5260] bg-gradient-to-br from-[#0d2634] to-[#091624] p-5 sm:p-6">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#57dfd8]/10 text-[#57dfd8]" aria-hidden="true"><Icon name="store" /></span>
                <div className="min-w-0">
                  <h2 className="m-0 text-lg font-semibold text-white">Store pickup available</h2>
                  <p className="mb-1 mt-2 text-sm text-[#c4d4e1]">Pick up your order at 2498 Summit St, Columbus, OH 43202.</p>
                  <p className="m-0 text-sm text-[#9bb3c9]">Pay at pickup. Prepaid payment is not available right now.</p>
                </div>
              </div> : <div className={tw("pd-delivery-options")}>
                {[['home','truck','Home shipping','Eligible products across all 50 states','Restrictions may apply'],['local','truck','Local delivery','Approved Columbus ZIP codes','Eligibility checked at checkout'],['pickup','store','Store pickup','2498 Summit St, Columbus','OH 43202']].filter(([value])=>deliveryOptions?.[value==='home'?'homeEnabled':value==='local'?'localEnabled':'pickupEnabled']).map(([value, icon, title, line1, line2]) => (
                  <label
                    key={value}
                    className={tw(delivery === value ? "selected" : "")}
                  >
                    <input
                      type="radio"
                      disabled={false}
                      name="delivery"
                      value={value}
                      checked={delivery === value}
                      onChange={() => setDelivery(value)}
                    />
                    <div>
                      <Icon name={icon} />
                      <strong>{title}</strong>
                      <span>{line1}</span>
                      <span>{line2}</span>
                    </div>
                  </label>
                ))}
              </div>}
            </fieldset>
            {!pickupOnly && <div className={tw("pd-delivery-summary")}>
              <Icon name={delivery === "home" ? "truck" : "store"} />
              <div>
                <strong>
                  {delivery === "home" ? "Home Shipping" : delivery === "local" ? "Local Delivery" : "Pickup from Store"}
                </strong>
                <p>
                  {delivery === "home"
                    ? "Delivery timing confirmed before ordering"
                    : "Collect at our Columbus, Ohio store"}
                </p>
                <p>
                  {delivery === "home"
                    ? "Shipping charges shown at checkout"
                    : "Free pickup · Availability confirmed at checkout"}
                </p>
              </div>
            </div>}

            {variantState.error && <p role="alert">{variantState.error}. Reload to retry.</p>}
            {variants.length>0 && <label className="my-4 block">Choose an option<select value={selectedVariant?.id || ''} onChange={e=>{setChosenVariant(e.target.value);setQuantity(1);}} className="mt-2 block w-full rounded border border-[#30495f] bg-[#071321] p-3"><option value="">Select an option</option>{variants.map(v=><option key={v.id} value={v.id} disabled={v.available===false||(v.quantity!=null&&Number(v.quantity)<=0)}>{v.title} - ${Number(v.selling_price).toFixed(2)}</option>)}</select></label>}
            <label className={tw("pd-quantity-label")} htmlFor="pd-quantity">{cmsText("product-page", "pd-product-layout.text-9")}</label>
            <div className={tw("pd-quantity")}>
              <button
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                −
              </button>
              <input
                id="pd-quantity"
                type="number"
                min="1"
                max={product.stock ?? undefined}
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.min(
                      product.stock ?? Infinity,
                      Math.max(1, Number(event.target.value) || 1),
                    ),
                  )
                }
              />
              <button
                aria-label="Increase quantity"
                disabled={!product.inStock || quantity >= (product.stock ?? Infinity)}
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>
            <button
              className={tw("pd-primary pd-add")}
              disabled={!product.inStock || variantMissing || shoppingBusy}
              onClick={() => addToCart()}
            >
              <Icon name="cart" />{cmsText("product-page", "pd-product-layout.text-10")}</button>
            <button
              className={tw("pd-buy")}
              disabled={!product.inStock || variantMissing || shoppingBusy}
              onClick={async () => {
                try { await addCart(product.id, quantity, selectedVariant?.id || 0); navigate(`/checkout?delivery=${delivery}`); }
                catch (error) { setStatus(error.message); }
              }}
            >{cmsText("product-page", "pd-product-layout.text-11")}</button>
            <p className={tw("pd-status")} role="status">
              {status}
            </p>
            <div className={tw("pd-trust")}>
              {cmsList("product-page", "pd-product-layout-items-2").map(([icon, title, text]) => (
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
        </section>
      </div>
      <section className={tw("pd-details-section")} hidden={cmsHidden("product-page", "pd-details-section")}>
        <div className={tw("pd-container")}>
          <div
            id="pd-tabs"
            className={tw("pd-tabs")}
            role="tablist"
            aria-label="Product information"
          >
            {tabs.map((title, index) => (
              <button
                key={title}
                ref={(element) => {
                  tabButtons.current[index] = element;
                }}
                role="tab"
                id={`pd-tab-${index}`}
                aria-selected={tab === index}
                aria-controls={`pd-panel-${index}`}
                tabIndex={tab === index ? 0 : -1}
                className={tw(tab === index ? "selected" : "")}
                onClick={() => setTab(index)}
                onKeyDown={(event) => changeTab(event, index)}
              >
                {title}
              </button>
            ))}
          </div>
          <div
            className={tw("pd-detail-panel")}
            role="tabpanel"
            id={`pd-panel-${tab}`}
            aria-labelledby={`pd-tab-${tab}`}
            tabIndex={0}
          >
            <div className={tw("pd-detail-copy")}>
              <h2>{[product.name, "HOW TO USE", "BENEFITS OF USE", "SPECIFICATIONS"][tab]}</h2>
              <ProductRichText
                value={[product.description, product.how_to_use, product.benefits, product.specifications][tab]}
              />
            </div>
            <div className={tw("pd-detail-art")}>
              {product.image ? <img src={product.image} alt={product.name} className="w-full object-contain" /> : <Placeholder label="No product image available" />}
            </div>
          </div>
        </div>
      </section>
      <section className={tw("pd-related pd-container")} hidden={cmsHidden("product-page", "pd-related")}>
        <div className={tw("pd-section-heading")}>
          <h2>{cmsText("product-page", "pd-related.text-1")}</h2>
          <Link to={cmsText("product-page", "pd-related.url-2")}>{cmsText("product-page", "pd-related.text-3")}<Icon name="arrow" />
          </Link>
        </div>
        <div className={tw("pd-related-grid")}>
          {related.map((item) => (
            <article key={item.id}>
              <div className={tw(`pd-related-image pd-color-blue`)}>
                {item.image ? (
                  <img src={item.image} alt={item.name} loading="lazy" />
                ) : (
                  <Placeholder label="Product image" />
                )}
                <button
                  className={tw(
                    `pd-related-wish ${wishlist.includes(item.id) ? "selected" : ""}`,
                  )}
                  aria-label={`Save ${item.name} to wishlist`}
                  aria-pressed={wishlist.includes(item.id)}
                  onClick={() => toggleWish(item.id)}
                >
                  <Icon name="heart" />
                </button>
              </div>
              <div className={tw("pd-related-copy")}>
                <h3>
                  <Link to={productPath(item)}>{item.name}</Link>
                </h3>
                <p className="text-xs text-[#9bb3c9]">{item.inStock ? "In stock" : "Out of stock"}</p>
                <strong>${item.price.toFixed(2)}</strong>
                <button
                  onClick={() => {
                    addCart(item.id);
                  }}
                >
                  <Icon name="cart" />{cmsText("product-page", "pd-related.text-4")}</button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={tw("pd-reviews")} hidden={cmsHidden("product-page", "pd-reviews")}>
        <div className={`${tw("pd-container")} py-8 space-y-5`}>
          <h2 className="text-3xl font-bold text-[#a0f1e5]">{cmsText("product-page", "pd-reviews.text-1")}</h2>
          {productReviews.loading && <p role="status">Loading reviews...</p>}
          {productReviews.error && <p role="alert">{productReviews.error} <button onClick={productReviews.retry}>Retry</button></p>}
          {!productReviews.loading && !productReviews.error && !productReviews.total && <p>No reviews yet. Be the first to share your experience.</p>}
          <div className="my-6 grid gap-5 md:grid-cols-2">
            {productReviews.reviews.map(review => <article key={review.id} className="flex min-w-0 flex-col rounded-2xl border border-[#263d54] bg-gradient-to-br from-[#101e30] to-[#081522] p-5 shadow-[0_12px_32px_#0003] sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div aria-label={`${review.rating} out of 5 stars`} className="text-base tracking-[0.12em] text-amber-400">{'\u2605'.repeat(review.rating)}{'\u2606'.repeat(5 - review.rating)}</div>
                <span className="rounded-full border border-[#57dfd855] bg-[#57dfd810] px-3 py-1 text-xs font-medium text-[#8dece5]">{review.rating}/5</span>
              </div>
              <h3 className="m-0 text-lg font-semibold leading-snug text-white break-words">{review.title || "Customer review"}</h3>
              <p className="my-3 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#c4d4e1]">{review.message}</p>
              <div className="mt-2 flex items-center gap-3 border-0 border-t border-solid border-[#263d54] pt-4">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#16394a] text-sm font-semibold text-[#8dece5]">{String(review.reviewer_name || "C").trim().slice(0,1).toUpperCase()}</span>
                <div className="min-w-0"><p className="m-0 truncate text-sm font-medium text-white">{review.reviewer_name || "Customer"}</p><time className="mt-1 block text-xs text-[#91a8bd]" dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString("en-US", {year:"numeric",month:"short",day:"numeric"})}</time></div>
              </div>
            </article>)}
          </div>
          <div>
            <p>Share your experience with this product.</p>
            <button
              className={tw("pd-primary")}
              onClick={() => setModal("review")}
            >{cmsText("product-page", "pd-reviews.text-3")}</button>
          </div>
        </div>
      </section>
      <dialog
        ref={dialog}
        className={tw("pd-dialog")}
        aria-labelledby="pd-dialog-title"
        onClose={() => setModal(null)}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        {modal && (
          <>
            <button
              className={tw("pd-dialog-close")}
              aria-label="Close dialog"
              onClick={() => dialog.current.close()}
            >
              <Icon name="close" />
            </button>
            <h2 id="pd-dialog-title">
              {modal === "zoom"
                ? "Product image"
                : modal === "video"
                  ? "Product video"
                  : "Write a review"}
            </h2>
            {modal === "zoom" ? (
              <div className={tw("pd-zoom-placeholder")}>
                {gallery[imageIndex].image ? (
                  <img
                    src={gallery[imageIndex].image}
                    alt={gallery[imageIndex].label}
                  />
                ) : (
                  <Placeholder label="No product image available" />
                )}
              </div>
            ) : modal === "video" ? (
              <p>{cmsText("product-page", "general.text-11")}</p>
            ) : (
              <ProductReviewForm key={product.id} productId={product.id} className={tw("pd-review-form")} buttonClassName={tw("pd-primary")} onSuccess={message => { setStatus(message); dialog.current.close(); }} />
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
