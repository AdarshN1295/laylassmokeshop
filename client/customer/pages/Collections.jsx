import NewsletterForm from "../src/components/NewsletterForm.jsx";
import { useWebsiteContent, cmsText, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import { policyPath } from "../src/lib/policies.js";
import { useShopping } from "../src/lib/useShopping.js";
import { addCart, toggleWishlist } from "../src/lib/shoppingStore.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useMemo, useState } from "react";
import { useCatalog, productPath } from "../src/lib/catalog.js";
import { Link, useSearchParams } from "react-router-dom";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "cl-page":
    "[@layer_r8k]:[--cl-cyan:#00e5ee] [@layer_r8k]:[--cl-text:#b7c9d8] [@layer_r8k]:[min-height:100vh] [@layer_r8k]:[background:radial-gradient(ellipse_at_0_30%,#281d442b,transparent_50%),linear-gradient(120deg,#0b101d,#030e16_65%,#090b17)] [@layer_r8k]:[color:#f5f7fc] [@layer_r8k]:[font:14px/1.4_'Barlow',Arial,sans-serif] [@layer_r8k]:overflow-hidden [@layer_r8l]:[&_*]:box-border [@layer_r8m]:[&_a]:[color:inherit] [@layer_r8m]:[&_a]:no-underline [@layer_r8n]:[&_button]:[font:inherit] [@layer_r8o]:[&_input]:[font:inherit] [@layer_r8p]:[&_select]:[font:inherit] [@layer_r8q]:[&_button]:cursor-pointer [@layer_r8r]:[&_svg]:[width:22px] [@layer_r8r]:[&_svg]:[height:22px] [@layer_r8r]:[&_svg]:shrink-0 [@layer_r8s]:[&_h1]:[margin:0] [@layer_r8t]:[&_h2]:[margin:0] [@layer_r8u]:[&_h3]:[margin:0] [@layer_r8v]:[&_p]:[margin:0] [@layer_r8w]:[&_button:focus-visible]:[outline:2px_solid_var(--cl-cyan)] [@layer_r8w]:[&_button:focus-visible]:[outline-offset:4px] [@layer_r8x]:[&_a:focus-visible]:[outline:2px_solid_var(--cl-cyan)] [@layer_r8x]:[&_a:focus-visible]:[outline-offset:4px] [@layer_r8y]:[&_input:focus-visible]:[outline:2px_solid_var(--cl-cyan)] [@layer_r8y]:[&_input:focus-visible]:[outline-offset:4px] [@layer_r8z]:[&_select:focus-visible]:[outline:2px_solid_var(--cl-cyan)] [@layer_r8z]:[&_select:focus-visible]:[outline-offset:4px] [@layer_r90]:[&_summary:focus-visible]:[outline:2px_solid_var(--cl-cyan)] [@layer_r90]:[&_summary:focus-visible]:[outline-offset:4px] motion-reduce:[@layer_rg3]:[&_*]:[scroll-behavior:auto] motion-reduce:[@layer_rg3]:[&_*]:[transition:none]",
  "cl-container":
    "[@layer_r91]:[width:min(1280px,89%)] [@layer_r91]:[margin-inline:auto] max-[1100px]:[@layer_rdj]:[width:89%] max-[700px]:[@layer_rdy]:[width:92%]",
  "cl-announcement":
    "[@layer_r92]:flex [@layer_r92]:items-center [@layer_r92]:justify-center [@layer_r92]:[gap:7px] [@layer_r92]:[height:38px] [@layer_r92]:[font-size:12px] [@layer_r92]:[background:linear-gradient(90deg,#04131d,#100b19)] [@layer_r92]:relative [@layer_r93]:[&>span]:[color:#48b3c4] [@layer_r93]:[&>span]:[margin-inline:35px] [@layer_r93]:[&>span]:[font-size:20px] [@layer_r94]:[&_svg]:[width:18px] [@layer_r94]:[&_svg]:[height:18px] [@layer_r94]:[&_svg]:[color:var(--cl-cyan)] [@layer_r95]:[&>div]:absolute [@layer_r95]:[&>div]:[right:5.5%] [@layer_r95]:[&>div]:[font-size:11px] [@layer_r95]:[&>div]:[color:#b9c5d7] [@layer_r95]:[&>div]:flex [@layer_r95]:[&>div]:[gap:7px] max-[900px]:[@layer_rdp]:[&>div]:[font-size:10px] max-[700px]:[@layer_rdz]:[&>div]:hidden max-[700px]:[@layer_re0]:[font-size:10px] max-[700px]:[@layer_re0]:[height:32px] max-[700px]:[@layer_re1]:[&>span]:[margin-inline:18px]",
  "cl-header":
    "[@layer_r96]:flex [@layer_r96]:items-center [@layer_r96]:justify-between [@layer_r96]:[height:83px] [@layer_r96]:[gap:25px] [@layer_r96]:relative [@layer_r96]:[z-index:2] [@layer_r9a]:[&_nav]:flex [@layer_r9a]:[&_nav]:[gap:32px] [@layer_r9a]:[&_nav]:font-semibold [@layer_r9a]:[&_nav]:[font-size:13px] [@layer_r9b]:[&_nav_a]:[padding:8px_0] [@layer_r9b]:[&_nav_a]:relative [@layer_r9c]:[&_nav_a:hover]:[color:var(--cl-cyan)] max-[1100px]:[@layer_rda]:[&_nav]:[gap:22px] max-[1100px]:[@layer_rda]:[&_nav]:[font-size:12px] max-[900px]:[@layer_rdk]:[&_nav]:[gap:14px] max-[900px]:[@layer_rdk]:[&_nav]:[font-size:11px] max-[700px]:[@layer_re2]:[height:74px] max-[700px]:[@layer_re3]:[&_nav]:hidden max-[700px]:[@layer_re3]:[&_nav]:absolute max-[700px]:[@layer_re3]:[&_nav]:[top:70px] max-[700px]:[@layer_re3]:[&_nav]:[left:0] max-[700px]:[@layer_re3]:[&_nav]:[right:0] max-[700px]:[@layer_re3]:[&_nav]:[padding:20px] max-[700px]:[@layer_re3]:[&_nav]:[background:#071525] max-[700px]:[@layer_re3]:[&_nav]:[border:1px_solid_#294055] max-[700px]:[@layer_re3]:[&_nav]:[border-radius:8px] max-[700px]:[@layer_re3]:[&_nav]:[gap:20px] max-[700px]:[@layer_re3]:[&_nav]:flex-wrap max-[700px]:[@layer_re3]:[&_nav]:[font-size:13px] max-[700px]:[@layer_re4]:[&_nav.ui-is-open]:flex",
  "cl-logo":
    "[@layer_r97]:flex [@layer_r97]:flex-col [@layer_r97]:items-center [@layer_r97]:[width:max-content] [@layer_r97]:[line-height:1] [@layer_r98]:[&>span]:[font-size:57px] [@layer_r98]:[&>span]:[line-height:.5] [@layer_r98]:[&>span]:[height:31px] [@layer_r98]:[&>span]:[color:var(--cl-cyan)] [@layer_r98]:[&>span]:[transform:rotate(-12deg)] [@layer_r99]:[&_strong]:[font-family:'Barlow_Condensed',sans-serif] [@layer_r99]:[&_strong]:font-extrabold [@layer_r99]:[&_strong]:[font-size:23px] max-[700px]:[@layer_re6]:[&_strong]:[font-size:20px]",
  "cl-header-actions":
    "[@layer_r9e]:flex [@layer_r9e]:[gap:25px] [@layer_r9e]:items-center [@layer_r9f]:[&_button]:[border:0] [@layer_r9f]:[&_button]:[background:transparent] [@layer_r9f]:[&_button]:[color:white] [@layer_r9f]:[&_button]:[padding:0] [@layer_r9f]:[&_button]:flex [@layer_r9g]:[&_svg]:[width:24px] [@layer_r9g]:[&_svg]:[height:24px] [@layer_r9j]:[&_.ui-cl-menu]:hidden max-[1100px]:[@layer_rdb]:[gap:20px] max-[900px]:[@layer_rdl]:[gap:16px] max-[700px]:[@layer_re5]:[&_.ui-cl-menu]:flex max-[700px]:[@layer_re7]:[&_svg]:[width:21px] max-[700px]:[@layer_re7]:[&_svg]:[height:21px]",
  "cl-cart":
    "[@layer_r9h]:relative [@layer_r9i]:[&_small]:absolute [@layer_r9i]:[&_small]:[right:-7px] [@layer_r9i]:[&_small]:[top:-7px] [@layer_r9i]:[&_small]:[width:17px] [@layer_r9i]:[&_small]:[height:17px] [@layer_r9i]:[&_small]:grid [@layer_r9i]:[&_small]:[place-items:center] [@layer_r9i]:[&_small]:[background:var(--cl-cyan)] [@layer_r9i]:[&_small]:[color:#002530] [@layer_r9i]:[&_small]:[border-radius:50%] [@layer_r9i]:[&_small]:[font-size:9px]",
  "cl-search":
    "[@layer_r9k]:flex [@layer_r9k]:items-center [@layer_r9k]:[gap:10px] [@layer_r9k]:[padding-bottom:16px] [@layer_r9k]:[color:var(--cl-cyan)] [@layer_r9l]:[&_input]:[width:100%] [@layer_r9l]:[&_input]:[background:#101c29] [@layer_r9l]:[&_input]:[border:1px_solid_#2b4053] [@layer_r9l]:[&_input]:[border-radius:5px] [@layer_r9l]:[&_input]:[padding:12px] [@layer_r9l]:[&_input]:[color:white]",
  "cl-hero":
    "[@layer_r9m]:[background:radial-gradient(ellipse_at_66%_35%,#75408435,transparent_40%),radial-gradient(ellipse_at_51%_80%,#285ca340,transparent_45%),linear-gradient(110deg,#030a10,#0a1022_70%,#171022)] [@layer_r9m]:[border-bottom:1px_solid_#161827] [@layer_r9q]:[&_h1]:[font-family:'Barlow_Condensed',Impact,sans-serif] [@layer_r9q]:[&_h1]:[font-size:86px] [@layer_r9q]:[&_h1]:[line-height:1.05] [@layer_r9q]:[&_h1]:[letter-spacing:-1px] [@layer_r9q]:[&_h1]:font-bold [@layer_r9r]:[&_h1_span]:[background:linear-gradient(90deg,#e4f4f7,var(--cl-cyan)_45%)] [@layer_r9r]:[&_h1_span]:[background-clip:text] [@layer_r9r]:[&_h1_span]:[color:transparent] [@layer_r9s]:[&_p]:[font-size:17px] [@layer_r9s]:[&_p]:[color:#c0dae6] [@layer_r9s]:[&_p]:[margin-top:8px] max-[900px]:[@layer_rdx]:[&_h1]:[font-size:77px] max-[700px]:[@layer_re9]:[&_h1]:[font-size:66px] max-[700px]:[@layer_rea]:[&_p]:[font-size:14px] max-[450px]:[@layer_rfs]:[&_h1]:[font-size:64px]",
  "cl-hero-inner":
    "[@layer_r9n]:[padding:30px_0_28px] [@layer_r9n]:relative max-[700px]:[@layer_re8]:[padding:23px_0_22px]",
  "cl-breadcrumb":
    "[@layer_r9o]:flex [@layer_r9o]:items-center [@layer_r9o]:[gap:8px] [@layer_r9o]:[font-size:13px] [@layer_r9o]:[color:#c4e1ea] [@layer_r9o]:[margin-bottom:8px] [@layer_r9p]:[&_svg]:[height:13px] [@layer_r9p]:[&_svg]:[width:13px]",
  "cl-category-shortcuts":
    "[@layer_r9t]:flex [@layer_r9t]:[gap:35px] [@layer_r9t]:[margin-top:27px] [@layer_r9u]:[&_button]:flex [@layer_r9u]:[&_button]:flex-col [@layer_r9u]:[&_button]:items-center [@layer_r9u]:[&_button]:[gap:6px] [@layer_r9u]:[&_button]:[background:none] [@layer_r9u]:[&_button]:[border:0] [@layer_r9u]:[&_button]:[color:#c1e4ee] [@layer_r9u]:[&_button]:[font-size:13px] [@layer_r9u]:[&_button]:[padding:0] [@layer_r9u]:[&_button]:[min-width:46px] [@layer_r9v]:[&_svg]:[height:27px] [@layer_r9v]:[&_svg]:[width:27px] [@layer_r9w]:[&_button.ui-selected]:[color:var(--cl-cyan)] [@layer_r9x]:[&_button:hover]:[color:var(--cl-cyan)] max-[700px]:[@layer_rec]:justify-between max-[700px]:[@layer_rec]:[gap:8px] max-[700px]:[@layer_rec]:[margin-top:24px] max-[700px]:[@layer_rec]:[max-width:480px] max-[700px]:[@layer_red]:[&_button]:[font-size:11px] max-[700px]:[@layer_red]:[&_button]:[min-width:0] max-[700px]:[@layer_ree]:[&_svg]:[width:24px] max-[700px]:[@layer_ree]:[&_svg]:[height:24px] max-[450px]:[@layer_rfr]:[&_button]:[font-size:10px]",
  "cl-hero-script":
    "[@layer_r9y]:absolute [@layer_r9y]:[right:0] [@layer_r9y]:[top:22px] [@layer_r9y]:[font-family:'Caveat',cursive] [@layer_r9y]:[color:#b9b2cb] [@layer_r9y]:[font-size:49px] [@layer_r9y]:font-normal [@layer_r9y]:[line-height:1.05] [@layer_r9y]:[transform:rotate(-12deg)] max-[900px]:[@layer_rdw]:[font-size:43px] max-[700px]:[@layer_reb]:[font-size:36px] max-[700px]:[@layer_reb]:[right:10px] max-[700px]:[@layer_reb]:[top:35px] max-[700px]:[@layer_reb]:[opacity:.65] max-[450px]:[@layer_rfe]:hidden",
  "cl-catalog":
    "[@layer_r9z]:grid [@layer_r9z]:[grid-template-columns:235px_minmax(0,1fr)] [@layer_r9z]:[gap:25px] [@layer_r9z]:[padding:28px_0_20px] [@layer_r9z]:[align-items:start] [@layer_r9z]:[scroll-margin-top:20px] min-[1400px]:[@layer_rd9]:[grid-template-columns:250px_minmax(0,1fr)] min-[1400px]:[@layer_rd9]:[gap:28px] max-[1100px]:[@layer_rdc]:[grid-template-columns:220px_minmax(0,1fr)] max-[1100px]:[@layer_rdc]:[gap:22px] max-[900px]:[@layer_rdm]:[grid-template-columns:190px_minmax(0,1fr)] max-[900px]:[@layer_rdm]:[gap:18px] max-[700px]:[@layer_ref]:flex max-[700px]:[@layer_ref]:flex-col max-[700px]:[@layer_ref]:[gap:15px] max-[700px]:[@layer_ref]:[padding-top:20px]",
  "cl-filters":
    "[@layer_ra0]:[padding:18px_18px_26px] [@layer_ra0]:[background:linear-gradient(135deg,#100d20b0,#050e18b0)] [@layer_ra0]:[border:1px_solid_#293043] [@layer_ra0]:[border-radius:9px] max-[900px]:[@layer_rdn]:[padding:17px_15px] max-[700px]:[@layer_reg]:hidden max-[700px]:[@layer_reg]:[width:100%] max-[700px]:[@layer_reh]:[&.ui-is-open]:block max-[700px]:[@layer_ret]:[&.ui-is-open]:grid max-[700px]:[@layer_ret]:[&.ui-is-open]:[grid-template-columns:1fr_1fr] max-[700px]:[@layer_ret]:[&.ui-is-open]:[gap:15px_25px] max-[450px]:[@layer_rfp]:[&.ui-is-open]:[gap:10px_16px]",
  "cl-filter-heading":
    "[@layer_ra1]:flex [@layer_ra1]:items-center [@layer_ra1]:justify-between [@layer_ra1]:[margin-bottom:22px] [@layer_ra2]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_ra2]:[&_h2]:[font-size:25px] [@layer_ra2]:[&_h2]:font-semibold [@layer_ra3]:[&_button]:[background:none] [@layer_ra3]:[&_button]:[border:0] [@layer_ra3]:[&_button]:[padding:0] [@layer_ra3]:[&_button]:[color:var(--cl-cyan)] [@layer_ra3]:[&_button]:underline [@layer_ra3]:[&_button]:[font-size:12px] max-[700px]:[@layer_reu]:[grid-column:1/-1] max-[700px]:[@layer_reu]:[margin-bottom:0]",
  "cl-show-more":
    "[@layer_ra4]:[background:none] [@layer_ra4]:[border:0] [@layer_ra4]:[padding:0] [@layer_ra4]:[color:var(--cl-cyan)] [@layer_ra4]:underline [@layer_ra4]:[font-size:12px] [@layer_rap]:[margin-top:5px]",
  "cl-filter-group":
    "[@layer_ra5]:[margin-bottom:28px] [@layer_ra6]:[&:last-child]:[margin-bottom:0] [@layer_ra7]:[&_summary]:list-none [@layer_ra7]:[&_summary]:cursor-pointer [@layer_ra7]:[&_summary]:flex [@layer_ra7]:[&_summary]:items-center [@layer_ra7]:[&_summary]:justify-between [@layer_ra7]:[&_summary]:font-semibold [@layer_ra7]:[&_summary]:[font-size:14px] [@layer_ra7]:[&_summary]:[margin-bottom:15px] [@layer_ra9]:[&_summary>span]:[color:#b5c4d5] [@layer_ra9]:[&_summary>span]:[font-size:15px] max-[700px]:[@layer_rev]:[margin-bottom:10px]",
  "cl-checkbox":
    "[@layer_rab]:flex [@layer_rab]:[gap:10px] [@layer_rab]:items-center [@layer_rab]:[margin:10px_0] [@layer_rab]:cursor-pointer [@layer_rab]:[color:#c9d3e0] [@layer_rab]:[font-size:12px] [@layer_rab]:[line-height:1.35] [@layer_rac]:[&_input]:appearance-none [@layer_rac]:[&_input]:[margin:0] [@layer_rac]:[&_input]:[width:17px] [@layer_rac]:[&_input]:[height:17px] [@layer_rac]:[&_input]:[border:1px_solid_#a1acbd] [@layer_rac]:[&_input]:[border-radius:3px] [@layer_rac]:[&_input]:[background:#080e18] [@layer_rac]:[&_input]:shrink-0 [@layer_rac]:[&_input]:cursor-pointer [@layer_rac]:[&_input]:grid [@layer_rac]:[&_input]:[place-content:center] [@layer_rad]:[&_input:checked]:[background:var(--cl-cyan)] [@layer_rad]:[&_input:checked]:[border-color:var(--cl-cyan)] [@layer_raf]:[&:has(input:checked)]:[color:var(--cl-cyan)]",
  "cl-price-caption":
    "[@layer_rag]:[font-size:12px] [@layer_rag]:[color:#92a8be]",
  "cl-price-slider":
    "[@layer_rah]:[width:100%] [@layer_rah]:[height:4px] [@layer_rah]:[accent-color:#f0effb] [@layer_rah]:cursor-pointer [@layer_rah]:[margin:8px_0_22px]",
  "cl-price-presets":
    "[@layer_rai]:flex [@layer_rai]:[gap:6px] [@layer_rai]:justify-between [@layer_raj]:[&_button]:[padding:9px_8px] [@layer_raj]:[&_button]:[border:0] [@layer_raj]:[&_button]:[border-radius:5px] [@layer_raj]:[&_button]:[background:#151726] [@layer_raj]:[&_button]:[color:#bec9d9] [@layer_raj]:[&_button]:[font-size:11px] [@layer_rak]:[&_button:hover]:[color:var(--cl-cyan)] max-[450px]:[@layer_rfq]:flex-wrap max-[450px]:[@layer_rfq]:justify-start",
  "cl-brand-search":
    "[@layer_ral]:flex [@layer_ral]:items-center [@layer_ral]:[gap:5px] [@layer_ral]:[background:#151b26] [@layer_ral]:[border-radius:5px] [@layer_ral]:[padding:9px] [@layer_ral]:[margin-bottom:12px] [@layer_ram]:[&_svg]:[width:14px] [@layer_ram]:[&_svg]:[height:14px] [@layer_ram]:[&_svg]:[color:#9ba9ba] [@layer_ran]:[&_input]:[width:100%] [@layer_ran]:[&_input]:[min-width:0] [@layer_ran]:[&_input]:[border:0] [@layer_ran]:[&_input]:[background:none] [@layer_ran]:[&_input]:[outline:none] [@layer_ran]:[&_input]:[color:white] [@layer_ran]:[&_input]:[font-size:11px]",
  "cl-rating-filter":
    "[@layer_raq]:flex [@layer_raq]:items-center [@layer_raq]:[gap:10px] [@layer_raq]:[background:none] [@layer_raq]:[border:0] [@layer_raq]:[padding:3px_6px] [@layer_raq]:[color:#f9cb00] [@layer_raq]:[width:100%] [@layer_raq]:[border-radius:4px] [@layer_raq]:text-left [@layer_rar]:[&>span]:[font-size:19px] [@layer_rar]:[&>span]:[letter-spacing:0] [@layer_rar]:[&>span]:whitespace-nowrap [@layer_ras]:[&_i]:not-italic [@layer_ras]:[&_i]:[color:#93a4b7] [@layer_rat]:[&_small]:[color:#dae2ea] [@layer_rat]:[&_small]:[font-size:12px] [@layer_rau]:[&.ui-selected]:[background:#143341] [@layer_rau]:[&.ui-selected]:[outline:1px_solid_#087a88]",
  "cl-toolbar":
    "[@layer_rav]:flex [@layer_rav]:justify-between [@layer_rav]:items-center [@layer_rav]:[margin:4px_0_16px] [@layer_rav]:[gap:12px] [@layer_rav]:[min-height:35px] [@layer_raw]:[&>p]:[font-size:12px] [@layer_raw]:[&>p]:[color:#afcce0] [@layer_rax]:[&>div]:flex [@layer_rax]:[&>div]:items-center [@layer_rax]:[&>div]:[gap:6px] max-[700px]:[@layer_rek]:[margin-top:0] max-[700px]:[@layer_rek]:flex-wrap max-[700px]:[@layer_rek]:[gap:10px] max-[700px]:[@layer_rel]:[&>div]:[gap:5px] max-[700px]:[@layer_rem]:[&>p]:[font-size:11px] max-[450px]:[@layer_rfj]:[&>p]:[width:100%] max-[450px]:[@layer_rfk]:[&>div]:[width:100%]",
  "cl-sort":
    "[@layer_ray]:flex [@layer_ray]:items-center [@layer_ray]:[gap:3px] [@layer_ray]:[border:1px_solid_#293949] [@layer_ray]:[border-radius:7px] [@layer_ray]:[padding:8px_10px] [@layer_ray]:[margin-right:7px] [@layer_ray]:whitespace-nowrap [@layer_ray]:[color:#c6d1e1] [@layer_ray]:[font-size:11px] [@layer_raz]:[&_select]:[border:0] [@layer_raz]:[&_select]:[outline:none] [@layer_raz]:[&_select]:[background:transparent] [@layer_raz]:[&_select]:[color:inherit] [@layer_raz]:[&_select]:[font-size:11px] [@layer_raz]:[&_select]:[max-width:125px] [@layer_raz]:[&_select]:cursor-pointer [@layer_rb0]:[&_option]:[background:#0d1725] [@layer_rb0]:[&_option]:[color:white] max-[700px]:[@layer_ren]:[padding:7px] max-[700px]:[@layer_ren]:[margin-right:3px] max-[700px]:[@layer_ren]:[font-size:10px] max-[700px]:[@layer_reo]:[&_select]:[font-size:10px] max-[700px]:[@layer_reo]:[&_select]:[max-width:103px] max-[450px]:[@layer_rfl]:[margin-left:auto]",
  "cl-view":
    "[@layer_rb1]:[border:1px_solid_#253649] [@layer_rb1]:[background:#08131f] [@layer_rb1]:[color:#8198b0] [@layer_rb1]:[border-radius:6px] [@layer_rb1]:[padding:6px] [@layer_rb1]:flex [@layer_rb1]:items-center [@layer_rb1]:justify-center [@layer_rb3]:[&_svg]:[width:20px] [@layer_rb3]:[&_svg]:[height:20px] [@layer_rb4]:[&.ui-selected]:[border-color:#087287] [@layer_rb4]:[&.ui-selected]:[color:var(--cl-cyan)] max-[700px]:[@layer_rep]:[padding:5px] max-[700px]:[@layer_req]:[&_svg]:[width:17px] max-[700px]:[@layer_req]:[&_svg]:[height:17px]",
  "cl-mobile-filter":
    "[@layer_rb2]:[border:1px_solid_#253649] [@layer_rb2]:[background:#08131f] [@layer_rb2]:[color:#8198b0] [@layer_rb2]:[border-radius:6px] [@layer_rb2]:[padding:6px] [@layer_rb2]:flex [@layer_rb2]:items-center [@layer_rb2]:justify-center [@layer_rb5]:hidden max-[700px]:[@layer_rer]:flex max-[700px]:[@layer_rer]:[gap:5px] max-[700px]:[@layer_rer]:[font-size:11px] max-[700px]:[@layer_rer]:[color:#c0dbe6] max-[700px]:[@layer_rer]:[padding:6px_8px] max-[700px]:[@layer_res]:[&_svg]:[width:15px] max-[700px]:[@layer_res]:[&_svg]:[height:15px]",
  "cl-product-grid":
    "[@layer_rb6]:grid [@layer_rb6]:[grid-template-columns:repeat(4,minmax(0,1fr))] [@layer_rb6]:[gap:19px_16px] min-[1400px]:[@layer_rd8]:[gap:20px] max-[1100px]:[@layer_rdd]:[gap:16px_12px] max-[900px]:[@layer_rdo]:[grid-template-columns:repeat(3,minmax(0,1fr))] max-[700px]:[@layer_rej]:[grid-template-columns:repeat(3,minmax(0,1fr))] max-[700px]:[@layer_rej]:[gap:14px_10px] max-[450px]:[@layer_rff]:[grid-template-columns:repeat(2,minmax(0,1fr))] max-[450px]:[@layer_rff]:[gap:14px_11px]",
  "cl-product-card":
    "[@layer_rb7]:[min-width:0] [@layer_rb7]:[border:1px_solid_#314052] [@layer_rb7]:[border-radius:9px] [@layer_rb7]:overflow-hidden [@layer_rb7]:[padding:2px] [@layer_rb7]:[background:linear-gradient(145deg,#121622,#040e18)] [@layer_rb7]:[transition:border-color_.2s] [@layer_rb8]:[&:hover]:[border-color:#168597]",
  "cl-product-image":
    "[@layer_rb9]:[aspect-ratio:1.15] [@layer_rb9]:relative [@layer_rb9]:[background:radial-gradient(ellipse_at_50%_100%,#343b4d,#181c29_60%,#121620)] [@layer_rb9]:[border-radius:7px] [@layer_rb9]:overflow-hidden [@layer_rba]:[&_img]:[width:100%] [@layer_rba]:[&_img]:[height:100%] [@layer_rba]:[&_img]:[object-fit:cover] min-[1400px]:[@layer_rd4]:[aspect-ratio:1.2] max-[450px]:[@layer_rfg]:[aspect-ratio:1.18]",
  "cl-image-placeholder":
    "[@layer_rbb]:absolute [@layer_rbb]:[inset:0] [@layer_rbb]:flex [@layer_rbb]:flex-col [@layer_rbb]:items-center [@layer_rbb]:justify-center [@layer_rbb]:[gap:8px] [@layer_rbb]:[color:#697a92] [@layer_rbc]:[&_svg]:[width:35px] [@layer_rbc]:[&_svg]:[height:35px] [@layer_rbc]:[&_svg]:[stroke-width:1] [@layer_rbd]:[&_span]:[font-size:10px] [@layer_rbd]:[&_span]:[letter-spacing:.5px]",
  "cl-badge":
    "[@layer_rbe]:absolute [@layer_rbe]:[left:5px] [@layer_rbe]:[top:5px] [@layer_rbe]:[background:#26f0a4] [@layer_rbe]:[color:#052f25] [@layer_rbe]:[border-radius:5px] [@layer_rbe]:[font-size:11px] [@layer_rbe]:font-semibold [@layer_rbe]:[padding:5px_10px] [@layer_rbf]:[&.ui-cl-sale]:[background:#ff466a] [@layer_rbf]:[&.ui-cl-sale]:[color:#3b0b19] max-[450px]:[@layer_rfm]:[font-size:10px] max-[450px]:[@layer_rfm]:[padding:4px_7px]",
  "cl-wishlist":
    "[@layer_rbg]:absolute [@layer_rbg]:[right:7px] [@layer_rbg]:[top:7px] [@layer_rbg]:grid [@layer_rbg]:[place-items:center] [@layer_rbg]:[width:27px] [@layer_rbg]:[height:27px] [@layer_rbg]:[border:0] [@layer_rbg]:[border-radius:50%] [@layer_rbg]:[background:#061019c9] [@layer_rbg]:[color:#c5dbe6] [@layer_rbg]:[padding:5px] [@layer_rbh]:[&_svg]:[height:17px] [@layer_rbh]:[&_svg]:[width:17px] [@layer_rbi]:[&.ui-selected]:[color:var(--cl-cyan)] [@layer_rbj]:[&.ui-selected_svg]:[fill:#00e5ee33]",
  "cl-product-info":
    "[@layer_rbk]:[padding:9px_7px_7px] [@layer_rbl]:[&_h3]:[font-size:12px] [@layer_rbl]:[&_h3]:[line-height:1.35] [@layer_rbl]:[&_h3]:font-semibold [@layer_rbl]:[&_h3]:[min-height:17px] [@layer_rbl]:[&_h3]:[overflow-wrap:anywhere] min-[1400px]:[@layer_rd5]:[&_h3]:[font-size:14px] min-[1400px]:[@layer_rd6]:[padding:10px] max-[1100px]:[@layer_rde]:[&_h3]:[font-size:11px] max-[1100px]:[@layer_rde]:[&_h3]:[min-height:30px] max-[700px]:[@layer_rey]:[padding:7px_5px] max-[450px]:[@layer_rfh]:[&_h3]:[font-size:12px] max-[450px]:[@layer_rfh]:[&_h3]:[min-height:32px]",
  "cl-stars":
    "[@layer_rbm]:[color:#ffd214] [@layer_rbm]:[font-size:14px] [@layer_rbm]:[line-height:1.35] [@layer_rbm]:whitespace-nowrap [@layer_rbm]:[margin-top:2px] [@layer_rbn]:[&>span]:[color:#8ba1b3] [@layer_rbo]:[&_small]:[color:#b1c0d0] [@layer_rbo]:[&_small]:[font-size:10px] [@layer_rbo]:[&_small]:[margin-left:5px] max-[700px]:[@layer_rf0]:[font-size:12px] max-[700px]:[@layer_rf1]:[&_small]:[font-size:9px]",
  "cl-product-price":
    "[@layer_rbp]:flex [@layer_rbp]:[gap:5px] [@layer_rbp]:items-center [@layer_rbp]:[min-height:25px] [@layer_rbp]:[margin-bottom:6px] [@layer_rbq]:[&_strong]:[color:var(--cl-cyan)] [@layer_rbq]:[&_strong]:[font-size:17px] [@layer_rbq]:[&_strong]:font-bold [@layer_rbr]:[&_del]:[font-size:12px] [@layer_rbr]:[&_del]:[color:#c5cbd6] max-[700px]:[@layer_rew]:[&_strong]:[font-size:15px] max-[700px]:[@layer_rez]:[&_del]:[font-size:10px] max-[450px]:[@layer_rfn]:[&_strong]:[font-size:16px]",
  "cl-add-cart":
    "[@layer_rbs]:flex [@layer_rbs]:items-center [@layer_rbs]:justify-center [@layer_rbs]:[gap:7px] [@layer_rbs]:[background:#04121b] [@layer_rbs]:[border:1px_solid_#02849b] [@layer_rbs]:[color:var(--cl-cyan)] [@layer_rbs]:[border-radius:5px] [@layer_rbs]:[padding:7px_5px] [@layer_rbs]:[width:100%] [@layer_rbs]:[font-size:12px] [@layer_rbs]:font-semibold [@layer_rbt]:[&:hover]:[background:#0a303c] [@layer_rbu]:[&_svg]:[width:16px] [@layer_rbu]:[&_svg]:[height:16px] max-[700px]:[@layer_rex]:[font-size:11px] max-[700px]:[@layer_rex]:[padding:6px_3px] max-[450px]:[@layer_rfo]:[font-size:12px]",
  "cl-card-perks":
    "[@layer_rbv]:flex [@layer_rbv]:items-center [@layer_rbv]:justify-between [@layer_rbv]:[gap:3px] [@layer_rbv]:[margin-top:11px] [@layer_rbv]:[color:#c5d6e5] [@layer_rbv]:[font-size:9px] [@layer_rbv]:font-medium [@layer_rbv]:whitespace-nowrap [@layer_rbw]:[&>span]:flex [@layer_rbw]:[&>span]:[gap:3px] [@layer_rbw]:[&>span]:items-center [@layer_rbx]:[&_svg]:[width:10px] [@layer_rbx]:[&_svg]:[height:10px] min-[1400px]:[@layer_rd7]:[font-size:9px] max-[1100px]:[@layer_rdf]:[font-size:8px] max-[1100px]:[@layer_rdf]:[gap:4px] max-[1100px]:[@layer_rdg]:[&_svg]:[width:9px] max-[1100px]:[@layer_rdg]:[&_svg]:[height:9px] max-[900px]:[@layer_rdq]:flex-col max-[900px]:[@layer_rdq]:items-start max-[900px]:[@layer_rdq]:[gap:4px] max-[900px]:[@layer_rdq]:[font-size:9px] max-[450px]:[@layer_rfi]:flex-wrap max-[450px]:[@layer_rfi]:justify-start max-[450px]:[@layer_rfi]:whitespace-normal max-[450px]:[@layer_rfi]:[gap:5px] max-[450px]:[@layer_rfi]:[font-size:8px] max-[450px]:[@layer_rfi]:[&>span]:[min-width:0]",
  "cl-pagination":
    "[@layer_rby]:flex [@layer_rby]:items-center [@layer_rby]:justify-center [@layer_rby]:[gap:18px] [@layer_rby]:[margin:26px_0_0] [@layer_rbz]:[&_button]:[border:0] [@layer_rbz]:[&_button]:[background:none] [@layer_rbz]:[&_button]:[color:#d6e2ef] [@layer_rbz]:[&_button]:[border-radius:50%] [@layer_rbz]:[&_button]:[width:35px] [@layer_rbz]:[&_button]:[height:35px] [@layer_rbz]:[&_button]:[font-size:15px] [@layer_rc0]:[&_button:first-child]:[font-size:28px] [@layer_rc1]:[&_button:last-child]:[font-size:28px] [@layer_rc2]:[&_button.ui-selected]:[background:#f5ffff] [@layer_rc2]:[&_button.ui-selected]:[color:#102833] [@layer_rc2]:[&_button.ui-selected]:[box-shadow:0_0_20px_#00e5ee70] [@layer_rc3]:[&_button:disabled]:[opacity:.3] [@layer_rc3]:[&_button:disabled]:cursor-default",
  "cl-list-view":
    "[@layer_rc4]:[grid-template-columns:1fr] [@layer_rc5]:[&_.ui-cl-product-card]:grid [@layer_rc5]:[&_.ui-cl-product-card]:[grid-template-columns:160px_1fr] [@layer_rc5]:[&_.ui-cl-product-card]:[gap:20px] [@layer_rc6]:[&_.ui-cl-product-image]:[aspect-ratio:1] [@layer_rc7]:[&_.ui-cl-product-info]:flex [@layer_rc7]:[&_.ui-cl-product-info]:flex-col [@layer_rc7]:[&_.ui-cl-product-info]:justify-center [@layer_rc7]:[&_.ui-cl-product-info]:items-start [@layer_rc8]:[&_.ui-cl-add-cart]:[width:200px] [@layer_rc8]:[&_.ui-cl-add-cart]:[max-width:100%] [@layer_rc9]:[&_.ui-cl-card-perks]:[gap:20px] [@layer_rc9]:[&_.ui-cl-card-perks]:[font-size:9px] max-[700px]:[@layer_rf9]:[grid-template-columns:1fr] max-[700px]:[@layer_rfa]:[&_.ui-cl-product-card]:[grid-template-columns:130px_1fr] max-[700px]:[@layer_rfa]:[&_.ui-cl-product-card]:[gap:10px] max-[700px]:[@layer_rfb]:[&_.ui-cl-card-perks]:flex-row max-[700px]:[@layer_rfc]:[&_.ui-cl-product-info_h3]:[min-height:0] max-[700px]:[@layer_rfd]:[&_.ui-cl-add-cart]:[width:150px] max-[450px]:[@layer_rfy]:[grid-template-columns:1fr] max-[450px]:[@layer_rfz]:[&_.ui-cl-product-card]:[grid-template-columns:115px_1fr] max-[450px]:[@layer_rg0]:[&_.ui-cl-product-info_h3]:[font-size:12px] max-[450px]:[@layer_rg0]:[&_.ui-cl-product-info_h3]:[min-height:0] max-[450px]:[@layer_rg1]:[&_.ui-cl-card-perks]:[font-size:6px] max-[450px]:[@layer_rg1]:[&_.ui-cl-card-perks]:[gap:5px] max-[450px]:[@layer_rg2]:[&_.ui-cl-product-image]:[height:100%] max-[450px]:[@layer_rg2]:[&_.ui-cl-product-image]:[aspect-ratio:auto] max-[450px]:[@layer_rg2]:[&_.ui-cl-product-image]:[min-height:150px]",
  "cl-empty":
    "[@layer_rca]:text-center [@layer_rca]:[padding:70px_15px] [@layer_rca]:[border:1px_dashed_#304053] [@layer_rca]:[border-radius:8px] [@layer_rca]:[color:#bed4e2] [@layer_rcb]:[&_h2]:[margin:15px_0_5px] [@layer_rcc]:[&_p]:[margin-bottom:20px] [@layer_rcd]:[&_button]:[border:0] [@layer_rcd]:[&_button]:[border-radius:5px] [@layer_rcd]:[&_button]:[background:var(--cl-cyan)] [@layer_rcd]:[&_button]:[color:#05232b] [@layer_rcd]:[&_button]:[padding:10px_20px]",
  "cl-newsletter":
    "[@layer_rce]:[padding:28px_0] [@layer_rce]:[background:radial-gradient(ellipse_at_0_20%,#50266940,transparent_60%),linear-gradient(110deg,#0b1020,#03182a)] [@layer_rcg]:[&_h2]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rcg]:[&_h2]:[letter-spacing:1.5px] [@layer_rcg]:[&_h2]:[font-size:32px] [@layer_rcg]:[&_h2]:[color:#c8a2fa] [@layer_rch]:[&_h2_span]:[color:var(--cl-cyan)] [@layer_rci]:[&_p]:[font-size:13px] [@layer_rci]:[&_p]:[margin:6px_0_18px] [@layer_rcj]:[&_form]:flex [@layer_rcj]:[&_form]:[max-width:480px] [@layer_rck]:[&_input]:[width:100%] [@layer_rck]:[&_input]:[min-width:0] [@layer_rck]:[&_input]:[border:1px_solid_#3b4354] [@layer_rck]:[&_input]:[background:#0d1522] [@layer_rck]:[&_input]:[color:white] [@layer_rck]:[&_input]:[padding:11px_15px] [@layer_rck]:[&_input]:[border-radius:6px_0_0_6px] [@layer_rck]:[&_input]:[font-size:12px] [@layer_rcl]:[&_form_button]:[background:var(--cl-cyan)] [@layer_rcl]:[&_form_button]:[color:#05232b] [@layer_rcl]:[&_form_button]:[border:0] [@layer_rcl]:[&_form_button]:[padding:11px_25px] [@layer_rcl]:[&_form_button]:whitespace-nowrap [@layer_rcl]:[&_form_button]:[border-radius:6px] [@layer_rcl]:[&_form_button]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rcl]:[&_form_button]:font-semibold [@layer_rcl]:[&_form_button]:[font-size:16px] [@layer_rcl]:[&_form_button]:[box-shadow:0_0_20px_#00e5ee55] [@layer_rcm]:[&_h3]:[font-family:'Barlow_Condensed',sans-serif] [@layer_rcm]:[&_h3]:[font-size:17px] [@layer_rcm]:[&_h3]:[letter-spacing:1px] [@layer_rcm]:[&_h3]:[color:#c4b6f0] [@layer_rcm]:[&_h3]:[margin-bottom:10px] [@layer_rcq]:[&_small]:block [@layer_rcq]:[&_small]:[font-size:11px] [@layer_rcq]:[&_small]:[color:#9adee8] [@layer_rcq]:[&_small]:[margin-top:8px] max-[900px]:[@layer_rds]:[&_form_button]:[padding-inline:15px] max-[900px]:[@layer_rdt]:[&_h2]:[font-size:28px] max-[700px]:[@layer_rf4]:[&_form]:[max-width:100%] max-[700px]:[@layer_rf5]:[&_h2]:[font-size:30px] max-[450px]:[@layer_rft]:[&_h2]:[font-size:28px] max-[450px]:[@layer_rfu]:[&_p]:[font-size:12px] max-[450px]:[@layer_rfv]:[&_form_button]:[padding:10px_16px] max-[450px]:[@layer_rfv]:[&_form_button]:[font-size:14px]",
  "cl-newsletter-grid":
    "[@layer_rcf]:grid [@layer_rcf]:[grid-template-columns:1.8fr_.8fr_.7fr] [@layer_rcf]:[gap:85px] [@layer_rcn]:[&>div>a]:block [@layer_rcn]:[&>div>a]:[font-size:12px] [@layer_rcn]:[&>div>a]:[line-height:1.5] [@layer_rcn]:[&>div>a]:[color:#b6c8de] [@layer_rco]:[&>div>a:hover]:[color:var(--cl-cyan)] max-[1100px]:[@layer_rdh]:[gap:60px] max-[900px]:[@layer_rdr]:[gap:30px] max-[900px]:[@layer_rdr]:[grid-template-columns:1.6fr_1fr_.7fr] max-[700px]:[@layer_rf2]:[grid-template-columns:1fr_1fr] max-[700px]:[@layer_rf2]:[gap:26px] max-[700px]:[@layer_rf3]:[&>div:first-child]:[grid-column:1/-1]",
  "cl-footer":
    "[@layer_rcp]:[&_a:hover]:[color:var(--cl-cyan)] [@layer_rcs]:[background:linear-gradient(110deg,#030c13,#020b11)] [@layer_rcu]:[&_.ui-cl-logo]:[margin-top:13px] [@layer_rcv]:[&_h3]:[font-size:14px] [@layer_rcv]:[&_h3]:font-semibold [@layer_rcv]:[&_h3]:[margin-bottom:10px]",
  "cl-social-links":
    "[@layer_rcr]:flex [@layer_rcr]:[gap:24px] [@layer_rcr]:font-bold [@layer_rcr]:[font-size:21px]",
  "cl-footer-grid":
    "[@layer_rct]:grid [@layer_rct]:[grid-template-columns:1.2fr_1fr_.8fr_1fr_1.3fr] [@layer_rct]:[gap:40px] [@layer_rct]:[padding:28px_0_25px] [@layer_rct]:[align-items:start] [@layer_rcw]:[&>div>a]:block [@layer_rcw]:[&>div>a]:[font-size:12px] [@layer_rcw]:[&>div>a]:[color:#b6c5d8] [@layer_rcw]:[&>div>a]:[line-height:1.5] max-[1100px]:[@layer_rdi]:[gap:25px] max-[900px]:[@layer_rdu]:[gap:20px] max-[900px]:[@layer_rdu]:[grid-template-columns:1fr_1fr_1fr_1fr] max-[900px]:[@layer_rdv]:[&>div:last-child]:[grid-column:2/-1] max-[700px]:[@layer_rf6]:[grid-template-columns:repeat(3,1fr)] max-[700px]:[@layer_rf6]:[gap:25px_20px] max-[700px]:[@layer_rf7]:[&>.ui-cl-logo]:[grid-column:1/-1] max-[700px]:[@layer_rf7]:[&>.ui-cl-logo]:[margin-top:0] max-[700px]:[@layer_rf8]:[&>div:last-child]:[grid-column:1/-1] max-[450px]:[@layer_rfw]:[gap:25px_15px] max-[450px]:[@layer_rfx]:[&>div>a]:[font-size:11px]",
  "cl-payments":
    "[@layer_rcx]:flex [@layer_rcx]:[gap:5px] [@layer_rcx]:flex-wrap [@layer_rcx]:[padding-top:6px] [@layer_rcy]:[&>span]:grid [@layer_rcy]:[&>span]:[place-items:center] [@layer_rcy]:[&>span]:[background:#f1f5fb] [@layer_rcy]:[&>span]:[border-radius:3px] [@layer_rcy]:[&>span]:[min-width:38px] [@layer_rcy]:[&>span]:[height:27px] [@layer_rcy]:[&>span]:[color:#133e84] [@layer_rcy]:[&>span]:[font-size:11px] [@layer_rcy]:[&>span]:font-extrabold [@layer_rcy]:[&>span]:italic [@layer_rcy]:[&>span]:[padding:0_4px] [@layer_rcz]:[&>span:nth-child(2)]:[background:#f52237] [@layer_rcz]:[&>span:nth-child(2)]:[color:#ffca13] [@layer_rcz]:[&>span:nth-child(2)]:[letter-spacing:-7px] [@layer_rcz]:[&>span:nth-child(2)]:[font-size:23px] [@layer_rcz]:[&>span:nth-child(2)]:[padding-right:10px] [@layer_rd0]:[&>span:nth-child(3)]:[background:#218ed0] [@layer_rd0]:[&>span:nth-child(3)]:[color:white] [@layer_rd0]:[&>span:nth-child(3)]:[font-size:10px] [@layer_rd1]:[&>span:last-child]:[color:#101419] [@layer_rd1]:[&>span:last-child]:not-italic",
  "cl-copyright":
    "[@layer_rd2]:[padding:14px_0] [@layer_rd2]:[color:#a9bfd1] [@layer_rd2]:[font-size:11px] [@layer_rd2]:[border-top:1px_solid_#152230]",
  "cl-sr-only":
    "[@layer_rd3]:absolute [@layer_rd3]:[width:1px] [@layer_rd3]:[height:1px] [@layer_rd3]:overflow-hidden [@layer_rd3]:[clip:rect(0,0,0,0)]",
  "cl-results": "max-[700px]:[@layer_rei]:[width:100%]",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}

// Replace this array with API results when the catalog endpoint is ready.
const PAGE_SIZE = 16;
function Icon({ name, ...props }) {
  const paths = {
    arrow: "M5 12h14m-5-5 5 5-5 5",
    chevron: "m9 5 7 7-7 7",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    grid: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z",
    list: "M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01",
    menu: "M3 6h18M3 12h18M3 18h18",
    filter: "M4 6h16M7 12h10M10 18h4",
    vape: "M8 6h8v16H8zM10 2h4v4m-3 5h2m-2 4h2",
    hookah: "M10 2h4m-2 0v13m-5 5h10l-3-5h-4l-3 5m0-13h10m-4 2c9-3 11 13 4 12",
    tobacco: "M3 8h18v12H3zM7 8V4h10v4m-10 8 4-4 3 2 3-3",
    accessories: "M4 8l8-5 8 5v12H4V8m4 0 4 3 4-3m-4 3v9",
    rolling: "M5 3h12l2 3v15H5zM8 7h6m-6 4h8m-8 4h8",
    grinder:
      "M5 6c0-4 14-4 14 0v13c0 4-14 4-14 0V6m0 0c0 4 14 4 14 0M5 12c0 4 14 4 14 0",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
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
function FilterGroup({ title, children }) {
  return (
    <details className={tw("cl-filter-group")} open>
      <summary>
        {title}
        <span>⌃</span>
      </summary>
      <div>{children}</div>
    </details>
  );
}
export default function Collections() {
  useWebsiteContent("shop-page");
  

  const [searchParams, setSearchParams] = useSearchParams();
  const categoryQuery = searchParams.get("category") || "";
  const { products: catalog, loading, error, retry } = useCatalog();
  const counts = field => [...new Set(catalog.map(item => item[field]))].map(value => [value, catalog.filter(item => item[field] === value).length]);
  const priceCeiling = Math.max(500, ...catalog.map(item => Math.ceil(item.price)));
  const categoryOptions = counts("category");
  const brandOptions = counts("brand");
  const types = counts("type").map(([value]) => value);
  const [selected, setSelected] = useState({
    availability: [],
    categories: [],
    brands: [],
    types: [],
  });
  const [maxPrice, setMaxPrice] = useState(Infinity);
  const [rating, setRating] = useState(null);
  const [brandQuery, setBrandQuery] = useState("");
  const [query, setQuery] = useState("");
  const searchQuery = searchParams.get("search") || query;
  const [showSearch, setShowSearch] = useState(true);
  const [moreBrands, setMoreBrands] = useState(false);
  const [sort, setSort] = useState("best");
  const [view, setView] = useState("grid");
  const [page, setPage] = useState(1);
  const { wishlistIds: wishlist, cartIds: cart, busy: shoppingBusy } = useShopping();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toggle = (group, value) => {
    setSelected((previous) => ({
      ...previous,
      [group]: previous[group].includes(value)
        ? previous[group].filter((item) => item !== value)
        : [...previous[group], value],
    }));
    setPage(1);
  };
  const reset = () => {
    setSearchParams({});
    setSelected({ availability: [], categories: [], brands: [], types: [] });
    setMaxPrice(Infinity);
    setRating(null);
    setBrandQuery("");
    setQuery("");
    setPage(1);
  };
  const filtered = useMemo(() => {
    const result = catalog.filter(
      (product) =>
        (!categoryQuery || [product.category, product.type, product.brand, product.name].some(value => String(value || "").toLowerCase().includes(categoryQuery.toLowerCase()))) &&
        product.price <= maxPrice &&
        (!rating || product.rating === rating) &&
        [product.name, product.brand, product.category, product.type, product.sku, ...(Array.isArray(product.tags) ? product.tags : [])].join(" ").toLowerCase().includes(searchQuery.trim().toLowerCase()) &&
        (!selected.categories.length ||
          selected.categories.includes(product.category)) &&
        (!selected.brands.length || selected.brands.includes(product.brand)) &&
        (!selected.types.length || selected.types.includes(product.type)) &&
        (!selected.availability.length ||
          selected.availability.includes(
            product.inStock ? "In Stock" : "Out of Stock",
          )),
    );
    if (sort === "low") result.sort((a, b) => a.price - b.price);
    if (sort === "high") result.sort((a, b) => b.price - a.price);
    if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "new") result.sort((a, b) => String(b.created_at || b.id).localeCompare(String(a.created_at || a.id)));
    return result;
  }, [catalog, selected, maxPrice, rating, sort, searchQuery, categoryQuery]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const checkbox = (group, label, count) => (
    <label className={tw("cl-checkbox")} key={label}>
      <input
        type="checkbox"
        checked={selected[group].includes(label)}
        onChange={() => toggle(group, label)}
      />
      <span>
        {label}
        {count !== undefined ? ` (${count})` : ""}
      </span>
    </label>
  );
  return (
    <div className={tw("cl-page")}>
      {categoryQuery && <div className="bg-[#0b1b28] px-[5%] py-3 text-sm text-white">{cmsText("shop-page", "general.text-1")}{categoryQuery} <button type="button" onClick={reset} className="ml-4 border-0 bg-transparent text-[#00e7e8]">{cmsText("shop-page", "general.text-2")}</button></div>}
      <StoreHeader onSearch={() => setShowSearch(!showSearch)} cartCount={cart.length} />
      {showSearch && (
        <div className={tw("cl-search cl-container")}>
          <Icon name="search" />
          <input
            autoFocus
            aria-label="Search products"
            placeholder={cmsText("shop-page", "general.text-3")}
            value={searchQuery}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchParams(previous => { const next = new URLSearchParams(previous); if(event.target.value) next.set("search", event.target.value); else next.delete("search"); return next; }, { replace: true });
              setPage(1);
            }}
          />
        </div>
      )}
      <section className={tw("cl-hero")} hidden={cmsHidden("shop-page", "cl-hero")}>
        <div className={tw("cl-container cl-hero-inner")}>
          <div className={tw("cl-breadcrumb")}>
            <Link to={cmsText("shop-page", "cl-hero.url-1")}>{cmsText("shop-page", "cl-hero.text-2")}</Link>
            <Icon name="chevron" />
            <span>{cmsText("shop-page", "cl-hero.text-3")}</span>
          </div>
          <h1>{cmsText("shop-page", "cl-hero.text-4")}<span>{cmsText("shop-page", "cl-hero.text-5")}</span>
          </h1>
          <p>{cmsText("shop-page", "cl-hero.text-6")}</p>
          <div className={tw("cl-category-shortcuts")}>
            {categoryOptions.map(([category]) => (
              <button
                key={category}
                className={tw(
                  selected.categories.includes(category) ? "selected" : "",
                )}
                onClick={() => toggle("categories", category)}
                aria-pressed={selected.categories.includes(category)}
              >
                <Icon
                  name={
                    {
                      Vapes: "vape",
                      Hookah: "hookah",
                      Tobacco: "tobacco",
                      Accessories: "accessories",
                      Rolling: "rolling",
                      Grinders: "grinder",
                    }[category]
                  }
                />
                {category}
              </button>
            ))}
          </div>
          <div className={tw("cl-hero-script")}>{cmsText("shop-page", "cl-hero.text-7")}<br />{cmsText("shop-page", "cl-hero.text-8")}<br />{cmsText("shop-page", "cl-hero.text-9")}</div>
        </div>
      </section>
      <div className={tw("cl-catalog cl-container")} id="cl-products">
        <aside
          className={tw(`cl-filters ${filtersOpen ? "is-open" : ""}`)}
          aria-label="Product filters"
         hidden={cmsHidden("shop-page", "aside")}>
          <div className={tw("cl-filter-heading")}>
            <h2>{cmsText("shop-page", "aside.text-1")}</h2>
            <button onClick={reset}>{cmsText("shop-page", "aside.text-2")}</button>
          </div>
          <FilterGroup title={cmsText("shop-page", "aside.text-3")}>
            {checkbox("availability", "In Stock", catalog.filter(item => item.inStock).length)}
            {checkbox("availability", "Out of Stock", catalog.filter(item => !item.inStock).length)}
          </FilterGroup>
          <FilterGroup title={cmsText("shop-page", "aside.text-4")}>
            <p className={tw("cl-price-caption")}>$0 – ${Number.isFinite(maxPrice) ? maxPrice : priceCeiling}</p>
            <input
              className={tw("cl-price-slider")}
              aria-label="Maximum price"
              type="range"
              min="0"
              max={priceCeiling}
              value={Number.isFinite(maxPrice) ? maxPrice : priceCeiling}
              onChange={(event) => {
                setMaxPrice(Number(event.target.value));
                setPage(1);
              }}
            />
            <div className={tw("cl-price-presets")}>
              {cmsList("shop-page", "aside-items-1").map((price) => (
                <button
                  key={price}
                  onClick={() => {
                    setMaxPrice(price);
                    setPage(1);
                  }}
                >
                  ${price}
                </button>
              ))}
            </div>
          </FilterGroup>
          <FilterGroup title={cmsText("shop-page", "aside.text-5")}>
            {categoryOptions.map(([label, count]) =>
              checkbox("categories", label, count),
            )}
          </FilterGroup>
          <div id="cl-brands">
            <FilterGroup title={cmsText("shop-page", "aside.text-6")}>
              <div className={tw("cl-brand-search")}>
                <Icon name="search" />
                <input
                  aria-label="Search brands"
                  placeholder={cmsText("shop-page", "aside.text-7")}
                  value={brandQuery}
                  onChange={(event) => setBrandQuery(event.target.value)}
                />
              </div>
              {brandOptions
                .filter(([label]) =>
                  label.toLowerCase().includes(brandQuery.toLowerCase()),
                )
                .slice(0, moreBrands || brandQuery ? brandOptions.length : 5)
                .map(([label, count]) => checkbox("brands", label, count))}
              <button
                className={tw("cl-show-more")}
                onClick={() => setMoreBrands(!moreBrands)}
              >
                {moreBrands ? "Show less" : "Show more"} ⌄
              </button>
            </FilterGroup>
          </div>
          <FilterGroup title={cmsText("shop-page", "aside.text-8")}>
            {types.map((label) => checkbox("types", label))}
          </FilterGroup>
          <FilterGroup title={cmsText("shop-page", "aside.text-9")}>
            {cmsList("shop-page", "aside-items-2").map((value, index) => (
              <button
                key={value}
                className={tw(
                  `cl-rating-filter ${rating === value ? "selected" : ""}`,
                )}
                onClick={() => {
                  setRating(rating === value ? null : value);
                  setPage(1);
                }}
                aria-label={`Filter by ${value} star rating`}
                aria-pressed={rating === value}
              >
                <span>
                  {"★".repeat(value)}
                  <i>{"☆".repeat(5 - value)}</i>
                </span>
                <small>({[56, 28, 12, 6, 2][index]})</small>
              </button>
            ))}
          </FilterGroup>
        </aside>
        <section className={tw("cl-results")} aria-label="Products" hidden={cmsHidden("shop-page", "cl-results")}>
          <div className={tw("cl-toolbar")}>
            <p>{cmsText("shop-page", "cl-results.text-1")}{filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}{cmsText("shop-page", "cl-results.text-2")}</p>
            <div>
              <button
                className={tw("cl-mobile-filter")}
                onClick={() => setFiltersOpen(!filtersOpen)}
                aria-expanded={filtersOpen}
              >
                <Icon name="filter" />{cmsText("shop-page", "cl-results.text-3")}</button>
              <label className={tw("cl-sort")}>
                <span>{cmsText("shop-page", "cl-results.text-4")}</span>
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="best">{cmsText("shop-page", "cl-results.text-5")}</option>
                  <option value="new">{cmsText("shop-page", "cl-results.text-6")}</option>
                  <option value="low">{cmsText("shop-page", "cl-results.text-7")}</option>
                  <option value="high">{cmsText("shop-page", "cl-results.text-8")}</option>
                  <option value="name">{cmsText("shop-page", "cl-results.text-9")}</option>
                </select>
              </label>
              <button
                className={tw(`cl-view ${view === "grid" ? "selected" : ""}`)}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              >
                <Icon name="grid" />
              </button>
              <button
                className={tw(`cl-view ${view === "list" ? "selected" : ""}`)}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <Icon name="list" />
              </button>
            </div>
          </div>
          <div
            className={tw(
              `cl-product-grid ${view === "list" ? "cl-list-view" : ""}`,
            )}
          >
            {loading && <p role="status">{cmsText("shop-page", "cl-results.text-10")}</p>}
            {error && <p role="alert">{error} <button onClick={retry}>{cmsText("shop-page", "cl-results.text-11")}</button></p>}
            {visible.map((product) => (
              <article className={tw("cl-product-card")} key={product.id}>
                <div className={tw("cl-product-image")}>
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                    />
                  ) : (
                    <div className={tw("cl-image-placeholder")}>
                      <Icon name="image" />
                      <span>{cmsText("shop-page", "cl-results.text-12")}</span>
                    </div>
                  )}
                  {product.badge && (
                    <span
                      className={tw(
                        `cl-badge ${product.oldPrice ? "cl-sale" : ""}`,
                      )}
                    >
                      {product.badge}
                    </span>
                  )}
                  <button
                    className={tw(
                      `cl-wishlist ${wishlist.includes(product.id) ? "selected" : ""}`,
                    )}
                    aria-label={`${wishlist.includes(product.id) ? "Remove" : "Save"} ${product.name} ${wishlist.includes(product.id) ? "from" : "to"} wishlist`}
                    aria-pressed={wishlist.includes(product.id)}
                    onClick={() => { toggleWishlist(product.id); }}
                  >
                    <Icon name="heart" />
                  </button>
                </div>
                <div className={tw("cl-product-info")}>
                  <h3><Link to={productPath(product)}>{product.name}</Link></h3>
                  <div
                    className={tw("cl-stars")}
                    aria-label={`${product.rating} out of 5 stars`}
                  >
                    {"★".repeat(product.rating)}
                    <span>{"☆".repeat(5 - product.rating)}</span>
                    <small>({product.reviews})</small>
                  </div>
                  <div className={tw("cl-product-price")}>
                    {product.oldPrice && (
                      <del>${product.oldPrice.toFixed(2)}</del>
                    )}
                    <strong>${product.price.toFixed(2)}</strong>
                  </div>
                  <button
                    className={tw("cl-add-cart")}
                    disabled={!product.inStock || shoppingBusy}
                    onClick={() => { addCart(product.id); }}
                  >
                    <Icon name="cart" />
                    {cart.includes(product.id) ? "Add Another" : "Add to Cart"}
                  </button>
                  <div className={tw("cl-card-perks")}>
                    <span>
                      <Icon name="truck" />{cmsText("shop-page", "cl-results.text-13")}</span>
                    <span>
                      <Icon name="shield" />{cmsText("shop-page", "cl-results.text-14")}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className={tw("cl-empty")}>
              <Icon name="search" />
              <h2>{cmsText("shop-page", "cl-results.text-15")}</h2>
              <p>{cmsText("shop-page", "cl-results.text-16")}</p>
              <button onClick={reset}>{cmsText("shop-page", "cl-results.text-17")}</button>
            </div>
          )}
          <nav className={tw("cl-pagination")} aria-label="Product pagination">
            <button
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                key={index}
                aria-current={currentPage === index + 1 ? "page" : undefined}
                className={tw(currentPage === index + 1 ? "selected" : "")}
                onClick={() => setPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
          </nav>
          <span className={tw("cl-sr-only")} role="status">
            {cart.length}{cmsText("shop-page", "cl-results.text-18")}{wishlist.length}{cmsText("shop-page", "cl-results.text-19")}</span>
        </section>
      </div>
      <section className={tw("cl-newsletter")} hidden={cmsHidden("shop-page", "cl-newsletter")}>
        <div className={tw("cl-container cl-newsletter-grid")}>
          <div>
            <h2>{cmsText("shop-page", "cl-newsletter.text-1")}<span>{cmsText("shop-page", "cl-newsletter.text-2")}</span>
            </h2>
            <p>{cmsText("shop-page", "cl-newsletter.text-3")}</p>
            <NewsletterForm placeholder={cmsText("shop-page", "cl-newsletter.text-4")} buttonText={cmsText("shop-page", "cl-newsletter.text-5")} />
          </div>
          <div>
            <h3>{cmsText("shop-page", "cl-newsletter.text-6")}</h3>
            {cmsList("shop-page", "cl-newsletter-items-3").map((text) => (
              <Link to={policyPath(text)} key={text}>
                {text}
              </Link>
            ))}
          </div>
          <div>
            <h3>{cmsText("shop-page", "cl-newsletter.text-7")}</h3>
            <div className={tw("cl-social-links")}>
              <a href={cmsText("shop-page", "cl-newsletter.url-8")} aria-label="Instagram">
                ◎
              </a>
              <a href={cmsText("shop-page", "cl-newsletter.url-9")} aria-label="Facebook">
                f
              </a>
              <a href={cmsText("shop-page", "cl-newsletter.url-10")} aria-label="TikTok">
                ♪
              </a>
              <a href={cmsText("shop-page", "cl-newsletter.url-11")} aria-label="YouTube">
                ▶
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
