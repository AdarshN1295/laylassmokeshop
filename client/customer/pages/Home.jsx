import { useWebsiteContent, cmsText, cmsImage, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import { useStoreDetails } from "../src/lib/storeDetails.js";
import { useShopping } from "../src/lib/useShopping.js";
import { addCart, toggleWishlist } from "../src/lib/shoppingStore.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { Link } from "react-router-dom";
import { useCatalog, productPath } from "../src/lib/catalog.js";
import { useState } from "react";

// Tailwind utility groups keep the responsive design beside this page.
// Original class names remain as hooks for descendant variants and custom artwork.
const pageClasses = {
  "smoke-home":
    "[@layer_r2]:[--cyan:#08e2ee] [@layer_r2]:[--muted:#b4b9bf] [@layer_r2]:[background:#070a0e] [@layer_r2]:[color:#f5f5f6] [@layer_r2]:[font-family:'Barlow',Arial,sans-serif] [@layer_r2]:[font-size:15px] [@layer_r2]:[line-height:1.5] [@layer_r2]:overflow-hidden [@layer_r3]:[&_*]:box-border [@layer_r4]:[&_a]:[color:inherit] [@layer_r4]:[&_a]:no-underline [@layer_r5]:[&_button]:[font:inherit] [@layer_r6]:[&_input]:[font:inherit] [@layer_r7]:[&_button]:cursor-pointer [@layer_r8]:[&_svg]:[width:22px] [@layer_r8]:[&_svg]:[height:22px] [@layer_r8]:[&_svg]:shrink-0 [@layer_r9]:[&_em]:not-italic [@layer_r9]:[&_em]:[color:var(--cyan)] [@layer_ra]:[&_p]:[color:var(--muted)] [@layer_ra]:[&_p]:[margin:10px_0_20px] [@layer_rb]:[&_h2]:[margin:0] [@layer_rc]:[&_h3]:[margin:0] [@layer_r57]:[&_:focus-visible]:[outline:2px_solid_var(--cyan)] [@layer_r57]:[&_:focus-visible]:[outline-offset:4px]",
  wrap: "[@layer_rd]:[width:min(1180px,85%)] [@layer_rd]:[margin-inline:auto] max-[1100px]:[@layer_r5c]:[width:88%] max-[480px]:[@layer_r6i]:[width:90%]",
  announcement:
    "[@layer_re]:relative [@layer_re]:text-center [@layer_re]:[background:#141415] [@layer_re]:[font-size:11px] [@layer_re]:[padding:7px_0] [@layer_re]:font-semibold [@layer_rf]:[&>span]:[padding:0_25px] [@layer_rf]:[&>span]:[color:#92959a] [@layer_rg]:[&>a]:absolute [@layer_rg]:[&>a]:[right:8%] [@layer_rg]:[&>a]:[color:#aaa] max-[800px]:[@layer_r6g]:[&>a]:hidden max-[480px]:[@layer_r6j]:[font-size:10px] max-[480px]:[@layer_r6k]:[&>span]:[padding:0_12px]",
  "smoke-header":
    "[@layer_rh]:[height:88px] [@layer_rh]:flex [@layer_rh]:items-center [@layer_rh]:justify-between [@layer_rh]:[gap:30px] [@layer_rh]:relative [@layer_rh]:[z-index:3] [@layer_rk]:[&_nav]:flex [@layer_rk]:[&_nav]:[gap:28px] [@layer_rk]:[&_nav]:[font-size:14px] [@layer_rk]:[&_nav]:font-medium [@layer_rl]:[&_nav_a:hover]:[color:var(--cyan)] max-[1100px]:[@layer_r5a]:[&_nav]:[gap:16px] max-[1100px]:[@layer_r5a]:[&_nav]:[font-size:12px] max-[800px]:[@layer_r5p]:[height:75px] max-[800px]:[@layer_r5r]:[&_nav]:hidden max-[800px]:[@layer_r5r]:[&_nav]:absolute max-[800px]:[@layer_r5r]:[&_nav]:[top:75px] max-[800px]:[@layer_r5r]:[&_nav]:[left:0] max-[800px]:[@layer_r5r]:[&_nav]:[right:0] max-[800px]:[@layer_r5r]:[&_nav]:[background:#0a141df5] max-[800px]:[@layer_r5r]:[&_nav]:[padding:20px] max-[800px]:[@layer_r5r]:[&_nav]:[border:1px_solid_#263641] max-[800px]:[@layer_r5r]:[&_nav]:[border-radius:8px] max-[800px]:[@layer_r5r]:[&_nav]:flex-wrap max-[800px]:[@layer_r5s]:[&_nav.ui-open]:flex",
  brand:
    "[@layer_ri]:flex [@layer_ri]:flex-col [@layer_ri]:items-center [@layer_ri]:font-extrabold [@layer_ri]:[line-height:1] [@layer_ri]:[font-size:20px] [@layer_ri]:whitespace-nowrap [@layer_rj]:[&>span]:[color:var(--cyan)] [@layer_rj]:[&>span]:[font-size:49px] [@layer_rj]:[&>span]:[height:35px] [@layer_rj]:[&>span]:[line-height:.6] [@layer_rj]:[&>span]:[transform:rotate(-10deg)] max-[480px]:[@layer_r6l]:[font-size:16px] max-[480px]:[@layer_r6m]:[&>span]:[font-size:40px] max-[480px]:[@layer_r6m]:[&>span]:[height:28px]",
  "smoke-footer":
    "[@layer_rm]:[&_a:hover]:[color:var(--cyan)] [@layer_r4r]:[background:#03090c] [@layer_r4r]:[border-top:1px_solid_#151e24]",
  "header-actions":
    "[@layer_rn]:flex [@layer_rn]:[gap:22px] [@layer_rn]:items-center [@layer_ro]:[&_button]:[background:none] [@layer_ro]:[&_button]:[border:0] [@layer_ro]:[&_button]:[color:white] [@layer_ro]:[&_button]:[padding:0] [@layer_ro]:[&_button]:flex [@layer_rr]:[&_.ui-menu-button]:hidden max-[1100px]:[@layer_r5b]:[gap:15px] max-[800px]:[@layer_r5t]:[&_.ui-menu-button]:flex max-[480px]:[@layer_r6n]:[gap:17px] max-[480px]:[@layer_r6o]:[&_svg]:[width:20px]",
  "cart-icon":
    "[@layer_rp]:relative [@layer_rq]:[&_small]:absolute [@layer_rq]:[&_small]:[right:-7px] [@layer_rq]:[&_small]:[top:-7px] [@layer_rq]:[&_small]:[background:var(--cyan)] [@layer_rq]:[&_small]:[color:#07171c] [@layer_rq]:[&_small]:[border-radius:50%] [@layer_rq]:[&_small]:[font-size:9px] [@layer_rq]:[&_small]:[width:16px] [@layer_rq]:[&_small]:text-center",
  "search-bar":
    "[@layer_rs]:flex [@layer_rs]:[padding-bottom:20px] [@layer_rs]:[gap:10px] [@layer_rt]:[&_input]:[flex:1] [@layer_rt]:[&_input]:[background:#171e25] [@layer_rt]:[&_input]:[border:1px_solid_#43505c] [@layer_rt]:[&_input]:[color:white] [@layer_rt]:[&_input]:[padding:12px] [@layer_rt]:[&_input]:[border-radius:5px]",
  hero: "[@layer_ru]:[margin-top:-88px] [@layer_ru]:[padding-top:88px] [@layer_ru]:relative [@layer_ru]:[min-height:590px] [@layer_ru]:[background-image:linear-gradient(90deg,#050a10_4%,#071019b8_45%,#05080a25_75%,#03060978),var(--hero-image)] [@layer_ru]:[background-size:cover] [@layer_ru]:[background-position:center,center_38%] [@layer_r10]:[&_h1]:[font-family:'Barlow_Condensed',Impact,sans-serif] [@layer_r10]:[&_h1]:[font-size:clamp(55px,6.5vw,100px)] [@layer_r10]:[&_h1]:[letter-spacing:-2px] [@layer_r10]:[&_h1]:[line-height:1] [@layer_r10]:[&_h1]:[margin:0_0_22px] [@layer_r10]:[&_h1]:font-extrabold [@layer_r11]:[&_h3]:[font-size:23px] [@layer_r11]:[&_h3]:font-semibold [@layer_r18]:[&_.ui-smoke-button]:[border-radius:30px] min-[1500px]:[@layer_r58]:[min-height:650px] max-[1100px]:[@layer_r5e]:[&_h1]:[font-size:75px] max-[800px]:[@layer_r5q]:[margin-top:-75px] max-[800px]:[@layer_r5q]:[padding-top:75px] max-[800px]:[@layer_r5q]:[min-height:560px] max-[800px]:[@layer_r5u]:[&_h1]:[font-size:68px] max-[800px]:[@layer_r5v]:[&_h3]:[font-size:19px] max-[800px]:[@layer_r5y]:[background-position:65%_center] max-[480px]:[@layer_r6p]:[min-height:540px] max-[480px]:[@layer_r6p]:[background-image:linear-gradient(90deg,#050a10ed,#071019a0),var(--hero-image)] max-[480px]:[@layer_r6q]:[&_h1]:[font-size:58px] max-[480px]:[@layer_r6q]:[&_h1]:[max-width:350px] max-[480px]:[@layer_r6q]:[&_h1]:[letter-spacing:-1px] max-[480px]:[@layer_r6s]:[&_h3]:[font-size:16px] max-[480px]:[@layer_r6s]:[&_h3]:[max-width:260px] max-[480px]:[@layer_r6s]:[&_h3]:[margin-top:15px]",
  "hero-haze":
    "[@layer_rv]:absolute [@layer_rv]:[inset:0] [@layer_rv]:[pointer-events:none] [@layer_rv]:[background:radial-gradient(ellipse_at_40%_53%,#06a5b32b,transparent_47%),radial-gradient(ellipse_at_67%_30%,#ac43ae33,transparent_35%)]",
  "hero-inner":
    "[@layer_rw]:relative [@layer_rw]:[padding-top:34px] min-[1500px]:[@layer_r59]:[padding-top:60px] max-[800px]:[@layer_r5x]:[padding-top:50px]",
  "hero-copy":
    "[@layer_rx]:[max-width:780px] [@layer_rz]:[&>.ui-handwritten]:block [@layer_rz]:[&>.ui-handwritten]:[margin-bottom:0] [@layer_r12]:[&>p]:[font-size:20px] [@layer_r12]:[&>p]:font-semibold [@layer_r12]:[&>p]:[color:white] [@layer_r12]:[&>p]:[margin:0_0_28px] max-[1100px]:[@layer_r5o]:[max-width:650px] max-[800px]:[@layer_r5w]:[&>p]:[font-size:17px] max-[480px]:[@layer_r6r]:[&>.ui-handwritten]:[font-size:43px] max-[480px]:[@layer_r6t]:[&>p]:[font-size:15px]",
  handwritten:
    "[@layer_ry]:[font-family:'Caveat',cursive] [@layer_ry]:font-normal [@layer_ry]:[font-size:50px] [@layer_ry]:[line-height:1]",
  "button-row":
    "[@layer_r13]:flex [@layer_r13]:[gap:16px] max-[480px]:[@layer_r6u]:[gap:10px]",
  "smoke-button":
    "[@layer_r14]:inline-flex [@layer_r14]:items-center [@layer_r14]:justify-center [@layer_r14]:[gap:16px] [@layer_r14]:[padding:12px_25px] [@layer_r14]:[border:1px_solid_var(--cyan)] [@layer_r14]:[border-radius:8px] [@layer_r14]:[background:var(--cyan)] [@layer_r14]:font-bold [@layer_r14]:[font-size:14px] [@layer_r14]:[box-shadow:0_0_20px_#00dceb3d] [@layer_r14]:[transition:transform_.2s,box-shadow_.2s] [@layer_r15]:[&:hover]:[transform:translateY(-2px)] [@layer_r15]:[&:hover]:[box-shadow:0_0_25px_#00dceb70] [@layer_r16]:[&_svg]:[width:17px] [@layer_r17]:[&.ui-outline]:[background:#06101677] [@layer_r17]:[&.ui-outline]:[box-shadow:none] [@layer_r17]:[&.ui-outline]:[border-radius:30px] max-[480px]:[@layer_r6v]:[padding:10px_15px] max-[480px]:[@layer_r6v]:[font-size:12px] max-[480px]:[@layer_r6v]:[gap:9px]",
  perks:
    "[@layer_r19]:flex [@layer_r19]:[gap:25px] [@layer_r19]:[margin:45px_0_30px] [@layer_r1a]:[&>div]:flex [@layer_r1a]:[&>div]:[gap:9px] [@layer_r1a]:[&>div]:items-center [@layer_r1b]:[&_svg]:[width:31px] [@layer_r1b]:[&_svg]:[height:31px] [@layer_r1b]:[&_svg]:[color:#d2d7dd] [@layer_r1c]:[&_strong]:block [@layer_r1c]:[&_strong]:[font-size:11px] [@layer_r1c]:[&_strong]:[line-height:1.5] [@layer_r1d]:[&_small]:block [@layer_r1d]:[&_small]:[font-size:11px] [@layer_r1d]:[&_small]:[line-height:1.5] [@layer_r1e]:[&_small]:[font-size:10px] [@layer_r1e]:[&_small]:[color:#a8adb5] max-[1100px]:[@layer_r5d]:[gap:16px] max-[800px]:[@layer_r60]:grid max-[800px]:[@layer_r60]:[grid-template-columns:repeat(2,1fr)] max-[800px]:[@layer_r60]:[max-width:400px] max-[800px]:[@layer_r60]:[margin-top:30px] max-[480px]:[@layer_r6w]:[gap:17px]",
  "hero-script":
    "[@layer_r1f]:absolute [@layer_r1f]:[right:-1%] [@layer_r1f]:[top:90px] [@layer_r1f]:[font-size:49px] [@layer_r1f]:[transform:rotate(-9deg)] [@layer_r1f]:[color:#ddd] max-[1100px]:[@layer_r5f]:hidden",
  "quality-stamp":
    "[@layer_r1g]:absolute [@layer_r1g]:[right:0] [@layer_r1g]:[top:335px] [@layer_r1g]:[border:1px_solid_#9a9c9f60] [@layer_r1g]:[outline:3px_double_#96979b40] [@layer_r1g]:[outline-offset:4px] [@layer_r1g]:[border-radius:50%] [@layer_r1g]:[height:100px] [@layer_r1g]:[width:100px] [@layer_r1g]:text-center [@layer_r1g]:[padding:24px_0] [@layer_r1g]:[font-size:10px] [@layer_r1g]:[letter-spacing:1px] [@layer_r1g]:[background:#07080988] max-[800px]:[@layer_r5z]:hidden",
  section:
    "[@layer_r1h]:[padding:36px_0_40px] max-[480px]:[@layer_r6x]:[padding-block:28px]",
  "section-heading":
    "[@layer_r1i]:flex [@layer_r1i]:justify-between [@layer_r1i]:items-center [@layer_r1i]:[gap:20px] [@layer_r1i]:[margin-bottom:22px] [@layer_r1k]:[&_h2_em]:[background:linear-gradient(90deg,#ad91ff,var(--cyan)_55%)] [@layer_r1k]:[&_h2_em]:[background-clip:text] [@layer_r1k]:[&_h2_em]:[color:transparent] [@layer_r1n]:[&_p]:[margin:3px_0_0] [@layer_r1n]:[&_p]:[font-size:14px] max-[480px]:[@layer_r6y]:items-start max-[480px]:[@layer_r6y]:[gap:12px] max-[480px]:[@layer_r6z]:[&_p]:[font-size:12px]",
  culture:
    "[@layer_r1l]:[&_h2_em]:[background:linear-gradient(90deg,#ad91ff,var(--cyan)_55%)] [@layer_r1l]:[&_h2_em]:[background-clip:text] [@layer_r1l]:[&_h2_em]:[color:transparent] [@layer_r3m]:grid [@layer_r3m]:[grid-template-columns:1.2fr_1fr_.6fr] [@layer_r3m]:[gap:40px] [@layer_r3m]:items-center [@layer_r3m]:[padding-top:20px] [@layer_r3m]:[padding-bottom:10px] max-[1100px]:[@layer_r5k]:[gap:25px] max-[800px]:[@layer_r67]:[grid-template-columns:1fr_1fr] max-[480px]:[@layer_r7w]:[grid-template-columns:1fr] max-[480px]:[@layer_r7w]:[gap:23px] max-[480px]:[@layer_r7w]:[padding-block:20px]",
  store:
    "[@layer_r1m]:[&_h2_em]:[background:linear-gradient(90deg,#ad91ff,var(--cyan)_55%)] [@layer_r1m]:[&_h2_em]:[background-clip:text] [@layer_r1m]:[&_h2_em]:[color:transparent] [@layer_r4g]:grid [@layer_r4g]:[grid-template-columns:.7fr_1.3fr] [@layer_r4g]:[gap:45px] [@layer_r4g]:items-center [@layer_r4g]:[background:radial-gradient(ellipse_at_0_100%,#37224725,transparent_70%)] [@layer_r4h]:[&_h3]:[margin-top:15px] [@layer_r4h]:[&_h3]:[font-size:20px] [@layer_r4i]:[&_p]:[font-size:14px] [@layer_r4i]:[&_p]:font-medium max-[800px]:[@layer_r6e]:[grid-template-columns:1fr_1.3fr] max-[800px]:[@layer_r6e]:[gap:20px] max-[480px]:[@layer_r88]:[grid-template-columns:1fr] max-[480px]:[@layer_r88]:[gap:25px]",
  "text-link":
    "[@layer_r1o]:[font-size:12px] [@layer_r1o]:font-semibold [@layer_r1o]:flex [@layer_r1o]:[gap:10px] [@layer_r1o]:items-center [@layer_r1o]:whitespace-nowrap [@layer_r1p]:[&_svg]:[width:17px] max-[480px]:[@layer_r71]:[font-size:10px] max-[480px]:[@layer_r71]:[gap:5px] max-[480px]:[@layer_r71]:[margin-top:7px]",
  "category-grid":
    "[@layer_r1q]:grid [@layer_r1q]:[grid-template-columns:repeat(6,minmax(0,1fr))] [@layer_r1q]:[gap:20px] max-[800px]:[@layer_r61]:[grid-template-columns:repeat(2,1fr)] max-[480px]:[@layer_r72]:[gap:12px]",
  "product-grid":
    "[@layer_r1r]:grid [@layer_r1r]:[grid-template-columns:repeat(4,1fr)] [@layer_r1r]:[gap:20px] max-[800px]:[@layer_r62]:[grid-template-columns:repeat(2,1fr)] max-[480px]:[@layer_r73]:[gap:12px]",
  "category-card":
    "block min-w-0 [&_img]:transition-[filter] [&_img]:duration-200 hover:[&_img]:drop-shadow-[0_0_8px_#08e2ee55] focus-visible:[&_img]:drop-shadow-[0_0_8px_#08e2ee55] hover:[&_.ui-circle-arrow]:border-cyan-300 hover:[&_.ui-circle-arrow]:text-cyan-300 [&_.ui-circle-arrow]:transition-colors [&_.ui-circle-arrow]:duration-200",
  "category-image":
    "block w-full h-auto aspect-[360/336] object-contain",
  "category-caption":
    "flex items-center justify-between gap-2 pt-3 pb-2 [&_h3]:font-['Barlow_Condensed',sans-serif] [&_h3]:text-lg [&_h3]:uppercase [&_h3]:leading-tight [&_.ui-circle-arrow]:shrink-0 [&_.ui-circle-arrow]:w-7 [&_.ui-circle-arrow]:h-7 [&_.ui-circle-arrow_svg]:w-4 [&_.ui-circle-arrow_svg]:h-4",
  "category-vape":
    "[@layer_r1v]:[background:radial-gradient(ellipse_at_25%_20%,#9b44be,#18162e_50%,#07080b_80%)]",
  "category-hookah":
    "[@layer_r1w]:[background:radial-gradient(ellipse_at_60%_25%,#71564b,#10191e_60%,#07080b)]",
  "category-tobacco":
    "[@layer_r1x]:[background:radial-gradient(ellipse_at_60%_25%,#704420,#201b17_60%,#07080b)]",
  "category-grinder":
    "[@layer_r1y]:[background:radial-gradient(ellipse_at_50%_20%,#716258,#161c22_60%,#07080b)]",
  "circle-arrow":
    "[@layer_r21]:flex [@layer_r21]:[border:1px_solid_#959ba3] [@layer_r21]:[border-radius:50%] [@layer_r21]:[height:35px] [@layer_r21]:[width:35px] [@layer_r21]:items-center [@layer_r21]:justify-center",
  "object-art":
    "[@layer_r23]:absolute [@layer_r23]:[width:95px] [@layer_r23]:[height:175px] [@layer_r23]:[left:50%] [@layer_r23]:[top:25px] [@layer_r23]:[transform:translateX(-50%)_rotate(13deg)] [@layer_r23]:[background:linear-gradient(90deg,#080a0f,#3cf1f7_10%,#32435b_19%,#141626_40%,#a459d5_63%,#070a15_77%,#4ce3e9_94%,#040810)] [@layer_r23]:[border-radius:20px_20px_15px_15px] [@layer_r23]:[box-shadow:15px_15px_25px_#0008,inset_0_0_0_2px_#898da06b] [@layer_r25]:[&.ui-vape_span]:absolute [@layer_r25]:[&.ui-vape_span]:[top:20px] [@layer_r25]:[&.ui-vape_span]:[left:18px] [@layer_r25]:[&.ui-vape_span]:[width:25px] [@layer_r25]:[&.ui-vape_span]:[height:55px] [@layer_r25]:[&.ui-vape_span]:[border:2px_solid_#8785a0] [@layer_r25]:[&.ui-vape_span]:[border-radius:15px] [@layer_r25]:[&.ui-vape_span]:[background:#11131f] [@layer_r26]:[&.ui-vape_i]:absolute [@layer_r26]:[&.ui-vape_i]:[top:27px] [@layer_r26]:[&.ui-vape_i]:[left:25px] [@layer_r26]:[&.ui-vape_i]:[width:11px] [@layer_r26]:[&.ui-vape_i]:[height:15px] [@layer_r26]:[&.ui-vape_i]:[border-radius:50%] [@layer_r26]:[&.ui-vape_i]:[background:#92a3b6] [@layer_r27]:[&.ui-hookah]:[width:19px] [@layer_r27]:[&.ui-hookah]:[height:155px] [@layer_r27]:[&.ui-hookah]:[background:linear-gradient(90deg,#4d2412,#e4a15c,#3a1c0c)] [@layer_r27]:[&.ui-hookah]:[border-radius:2px] [@layer_r27]:[&.ui-hookah]:[transform:translateX(-50%)] [@layer_r2a]:[&.ui-hookah_span]:absolute [@layer_r2a]:[&.ui-hookah_span]:[width:100px] [@layer_r2a]:[&.ui-hookah_span]:[height:150px] [@layer_r2a]:[&.ui-hookah_span]:[border:7px_solid_#29201e] [@layer_r2a]:[&.ui-hookah_span]:[border-left:0] [@layer_r2a]:[&.ui-hookah_span]:[border-radius:0_80%_70%_0] [@layer_r2a]:[&.ui-hookah_span]:[left:10px] [@layer_r2a]:[&.ui-hookah_span]:[top:20px] [@layer_r2b]:[&.ui-grinder]:[height:105px] [@layer_r2b]:[&.ui-grinder]:[width:140px] [@layer_r2b]:[&.ui-grinder]:[top:48px] [@layer_r2b]:[&.ui-grinder]:[transform:translateX(-50%)_rotate(-9deg)] [@layer_r2b]:[&.ui-grinder]:[border-radius:50%_/_20%] [@layer_r2b]:[&.ui-grinder]:[background:linear-gradient(90deg,#050607,#2c3034_22%,#000_52%,#353a3d_80%,#030405)] [@layer_r2b]:[&.ui-grinder]:[border:2px_solid_#64666b] [@layer_r2c]:[&.ui-wood]:[height:105px] [@layer_r2c]:[&.ui-wood]:[width:140px] [@layer_r2c]:[&.ui-wood]:[top:48px] [@layer_r2c]:[&.ui-wood]:[transform:translateX(-50%)_rotate(-9deg)] [@layer_r2c]:[&.ui-wood]:[border-radius:50%_/_20%] [@layer_r2c]:[&.ui-wood]:[background:linear-gradient(90deg,#050607,#2c3034_22%,#000_52%,#353a3d_80%,#030405)] [@layer_r2c]:[&.ui-wood]:[border:2px_solid_#64666b] [@layer_r2g]:[&.ui-wood]:[background:linear-gradient(90deg,#946335,#dfb374,#aa7544)] [@layer_r2g]:[&.ui-wood]:[border-color:#b88d62] [@layer_r2i]:[&.ui-tobacco]:[width:145px] [@layer_r2i]:[&.ui-tobacco]:[height:110px] [@layer_r2i]:[&.ui-tobacco]:[border-radius:50%] [@layer_r2i]:[&.ui-tobacco]:[top:60px] [@layer_r2i]:[&.ui-tobacco]:[background:repeating-conic-gradient(#482910_0deg_5deg,#a2743b_5deg_8deg,#201409_8deg_11deg)] [@layer_r2i]:[&.ui-tobacco]:[transform:translateX(-50%)_rotate(-12deg)] [@layer_r2i]:[&.ui-tobacco]:[box-shadow:0_0_35px_#a95c1933] [@layer_r2j]:[&.ui-papers]:[height:110px] [@layer_r2j]:[&.ui-papers]:[width:155px] [@layer_r2j]:[&.ui-papers]:[background:linear-gradient(135deg,#e6bf7e,#c79858)] [@layer_r2j]:[&.ui-papers]:[border-radius:2px] [@layer_r2j]:[&.ui-papers]:[transform:translateX(-50%)_rotate(-9deg)] [@layer_r2j]:[&.ui-papers]:[border-left:12px_solid_#ae7d40] [@layer_r2k]:[&.ui-papers_b]:[color:#b62919] [@layer_r2k]:[&.ui-papers_b]:[font:bold_49px_Georgia] [@layer_r2k]:[&.ui-papers_b]:absolute [@layer_r2k]:[&.ui-papers_b]:[top:30px] [@layer_r2k]:[&.ui-papers_b]:[left:12px] [@layer_r2m]:[&.ui-torch]:[height:145px] [@layer_r2m]:[&.ui-torch]:[width:35px] [@layer_r2m]:[&.ui-torch]:[background:linear-gradient(90deg,#231039,#8d3cf3,#d7b5ff,#341957)] [@layer_r2m]:[&.ui-torch]:[border-radius:8px] [@layer_r2m]:[&.ui-torch]:[transform:translateX(-50%)]",
  feature:
    "[@layer_r2p]:[background-image:var(--feature-banner)] [@layer_r2p]:[background-size:cover] [@layer_r2p]:[background-position:top_center] [@layer_r2p]:[background-repeat:no-repeat] [@layer_r2p]:overflow-hidden [@layer_r2s]:[&_h2]:[font-family:Georgia,serif] [@layer_r2s]:[&_h2]:[font-size:44px] [@layer_r2s]:[&_h2]:[line-height:1.05] [@layer_r2s]:[&_h2]:[margin:15px_0] [@layer_r2t]:[&_p]:[font-size:15px] max-[1100px]:[@layer_r5i]:[&_h2]:[font-size:38px] max-[480px]:[@layer_r7b]:[&_h2]:[font-size:29px] max-[480px]:[@layer_r7c]:[&_p]:[font-size:12px]",
  "feature-inner":
    "[@layer_r2q]:grid [@layer_r2q]:[grid-template-columns:1.05fr_1.1fr_.75fr] [@layer_r2q]:items-center [@layer_r2q]:[gap:25px] [@layer_r2q]:[min-height:350px] [@layer_r2q]:[padding-block:35px] max-[800px]:[@layer_r64]:[grid-template-columns:1fr_1fr] max-[480px]:[@layer_r7a]:[gap:10px] max-[480px]:[@layer_r7a]:[padding-block:28px]",
  eyebrow:
    "[@layer_r2r]:[color:var(--cyan)] [@layer_r2r]:[font-size:11px] [@layer_r2r]:font-bold [@layer_r2r]:[letter-spacing:1px] [@layer_r2r]:[background:#15242e] [@layer_r2r]:[border-radius:20px] [@layer_r2r]:[padding:5px_11px] max-[480px]:[@layer_r7d]:[font-size:8px] max-[480px]:[@layer_r7d]:[letter-spacing:.5px]",
  "featured-art":
    "[@layer_r2u]:relative [@layer_r2u]:[height:285px] [@layer_r2v]:[&_.ui-object-art]:[height:245px] [@layer_r2v]:[&_.ui-object-art]:[width:110px] [@layer_r2v]:[&_.ui-object-art]:[top:25px] [@layer_r2v]:[&_.ui-object-art]:[transform:translateX(-65%)_rotate(13deg)] [@layer_r2v]:[&_.ui-object-art]:[box-shadow:30px_20px_45px_#0008,0_0_55px_#74cbe42b] [@layer_r2w]:[&>.ui-handwritten]:absolute [@layer_r2w]:[&>.ui-handwritten]:[right:-3%] [@layer_r2w]:[&>.ui-handwritten]:[top:90px] [@layer_r2w]:[&>.ui-handwritten]:[font-size:37px] [@layer_r2w]:[&>.ui-handwritten]:[transform:rotate(-10deg)] [@layer_r2w]:[&>.ui-handwritten]:[color:#a3b6d6] max-[1100px]:[@layer_r5j]:[&>.ui-handwritten]:[font-size:30px] max-[480px]:[@layer_r7e]:[height:230px] max-[480px]:[@layer_r7f]:[&_.ui-object-art]:[width:80px] max-[480px]:[@layer_r7f]:[&_.ui-object-art]:[height:180px] max-[480px]:[@layer_r7f]:[&_.ui-object-art]:[top:25px] max-[480px]:[@layer_r7f]:[&_.ui-object-art]:[transform:translateX(-50%)_rotate(13deg)] max-[480px]:[@layer_r7g]:[&>.ui-handwritten]:[right:-8px] max-[480px]:[@layer_r7g]:[&>.ui-handwritten]:[top:130px] max-[480px]:[@layer_r7g]:[&>.ui-handwritten]:[font-size:26px]",
  "feature-benefits":
    "[@layer_r2x]:[&>div]:flex [@layer_r2x]:[&>div]:items-center [@layer_r2x]:[&>div]:[gap:17px] [@layer_r2x]:[&>div]:[margin:18px_0] [@layer_r2y]:[&_p]:[margin:0] [@layer_r2z]:[&_strong]:block [@layer_r2z]:[&_strong]:[font-size:13px] [@layer_r30]:[&_small]:block [@layer_r30]:[&_small]:[font-size:13px] [@layer_r31]:[&_small]:[color:#a5aab6] [@layer_r31]:[&_small]:[font-size:11px] [@layer_r32]:[&_.ui-circle-arrow]:[height:43px] [@layer_r32]:[&_.ui-circle-arrow]:[width:43px] max-[800px]:[@layer_r65]:[grid-column:1/-1] max-[800px]:[@layer_r65]:grid max-[800px]:[@layer_r65]:[grid-template-columns:repeat(2,1fr)] max-[800px]:[@layer_r65]:[gap:0_20px] max-[800px]:[@layer_r66]:[&>div]:[margin:8px_0] max-[480px]:[@layer_r7h]:[&_strong]:[font-size:11px] max-[480px]:[@layer_r7i]:[&_small]:[font-size:9px] max-[480px]:[@layer_r7j]:[&>div]:[gap:10px] max-[480px]:[@layer_r7k]:[&_.ui-circle-arrow]:[width:32px] max-[480px]:[@layer_r7k]:[&_.ui-circle-arrow]:[height:32px] max-[480px]:[@layer_r7k]:[&_.ui-circle-arrow]:shrink-0",
  "product-card":
    "[@layer_r33]:[border:1px_solid_#3f4047] [@layer_r33]:[border-radius:7px] [@layer_r33]:overflow-hidden [@layer_r33]:[background:linear-gradient(135deg,#171a20,#080d11)] [@layer_r33]:[box-shadow:0_2px_0_#7773]",
  "product-image":
    "[@layer_r34]:[height:185px] [@layer_r34]:relative [@layer_r34]:[background:radial-gradient(ellipse_at_50%_100%,#727a88,#16181d_70%)] [@layer_r34]:overflow-hidden [@layer_r35]:[&_.ui-object-art]:[top:45px] [@layer_r36]:[&_.ui-torch]:[top:30px] max-[480px]:[@layer_r7l]:[height:165px] max-[480px]:[@layer_r7m]:[&_.ui-object-art]:[transform:translateX(-50%)_scale(.8)]",
  wish: "[@layer_r37]:absolute [@layer_r37]:[top:12px] [@layer_r37]:[right:12px] [@layer_r37]:[border:0] [@layer_r37]:[background:none] [@layer_r37]:[color:#93979d] [@layer_r37]:[z-index:1] [@layer_r37]:[padding:0] [@layer_r38]:[&.ui-active]:[color:var(--cyan)] [@layer_r39]:[&.ui-active_svg]:[fill:#08e2ee33]",
  "product-details":
    "[@layer_r3a]:[padding:10px] [@layer_r3b]:[&_h3]:[font-size:13px] [@layer_r3b]:[&_h3]:font-semibold max-[480px]:[@layer_r7n]:[&_h3]:[font-size:11px] max-[480px]:[@layer_r7n]:[&_h3]:[min-height:32px] max-[480px]:[@layer_r7n]:[&_h3]:[line-height:1.4] max-[480px]:[@layer_r7o]:[padding:8px]",
  stars:
    "[@layer_r3c]:[color:#ffca30] [@layer_r3c]:[letter-spacing:1px] [@layer_r3c]:[font-size:15px] [@layer_r3d]:[&_small]:[font-size:10px] [@layer_r3d]:[&_small]:[color:#b7bcc3] [@layer_r3d]:[&_small]:[letter-spacing:0] max-[480px]:[@layer_r7p]:[font-size:12px]",
  price:
    "[@layer_r3e]:block [@layer_r3e]:[color:var(--cyan)] [@layer_r3e]:[margin:2px_0_12px] [@layer_r3e]:[font-size:17px] max-[480px]:[@layer_r7q]:[font-size:15px]",
  "add-cart":
    "[@layer_r3f]:[width:100%] [@layer_r3f]:flex [@layer_r3f]:items-center [@layer_r3f]:justify-center [@layer_r3f]:[gap:8px] [@layer_r3f]:[background:#060e12] [@layer_r3f]:[border:1px_solid_#087f8a] [@layer_r3f]:[border-radius:5px] [@layer_r3f]:[color:var(--cyan)] [@layer_r3f]:[padding:7px] [@layer_r3f]:[font-size:12px] [@layer_r3f]:font-semibold [@layer_r3g]:[&:hover]:[background:#103139] [@layer_r3h]:[&_svg]:[width:17px] [@layer_r3h]:[&_svg]:[height:17px] max-[480px]:[@layer_r7r]:[font-size:11px]",
  story:
    "[@layer_r3i]:[background-image:linear-gradient(90deg,#141021_0%,#0b1420e0_34%,#0b101b44_65%,#050a0e33),var(--story-image)] [@layer_r3i]:[background-size:cover] [@layer_r3i]:[background-position:center] [@layer_r3i]:[aspect-ratio:2159/728] [@layer_r3i]:flex [@layer_r3i]:items-center [@layer_r3i]:[padding:40px_0] [@layer_r3j]:[&_h2]:[font-family:Georgia,serif] [@layer_r3j]:[&_h2]:[font-size:34px] [@layer_r3j]:[&_h2]:[line-height:1.2] [@layer_r3j]:[&_h2]:[letter-spacing:1px] [@layer_r3k]:[&_h2_span]:[font-size:24px] [@layer_r3l]:[&_p]:[color:#d0d2dc] [@layer_r3l]:[&_p]:[font-size:16px] [@layer_r3l]:[&_p]:[line-height:1.5] max-[480px]:[@layer_r7s]:[padding-block:32px] max-[480px]:[@layer_r7t]:[&_h2]:[font-size:27px] max-[480px]:[@layer_r7u]:[&_h2_span]:[font-size:18px] max-[480px]:[@layer_r7v]:[&_p]:[font-size:13px]",
  "culture-photo":
    "[@layer_r3n]:[height:240px] [@layer_r3n]:[background-size:cover] [@layer_r3n]:[background-position:center] [@layer_r3n]:[border-radius:7px] [@layer_r3n]:relative [@layer_r3n]:overflow-hidden [@layer_r3r]:[&_.ui-handwritten]:absolute [@layer_r3r]:[&_.ui-handwritten]:[right:20px] [@layer_r3r]:[&_.ui-handwritten]:[top:20px] [@layer_r3r]:[&_.ui-handwritten]:[transform:rotate(-10deg)] [@layer_r3r]:[&_.ui-handwritten]:[font-size:42px] max-[800px]:[@layer_r69]:[height:230px] max-[480px]:[@layer_r7x]:[height:200px]",
  "culture-tips":
    "[@layer_r3o]:[height:240px] [@layer_r3o]:[background-size:cover] [@layer_r3o]:[background-position:center] [@layer_r3o]:[border-radius:7px] [@layer_r3o]:relative [@layer_r3o]:overflow-hidden [@layer_r3t]:flex [@layer_r3t]:items-end [@layer_r3t]:justify-end [@layer_r3t]:text-center [@layer_r3t]:[font-size:19px] [@layer_r3t]:[line-height:1.1] [@layer_r3t]:[padding:22px] [@layer_r3t]:[text-shadow:0_1px_8px_#000] [@layer_r3u]:[&_svg]:absolute [@layer_r3u]:[&_svg]:[bottom:10px] [@layer_r3u]:[&_svg]:[right:10px] max-[800px]:[@layer_r68]:hidden",
  "culture-copy":
    "[@layer_r3s]:[&_p]:[font-size:14px] max-[480px]:[@layer_r7y]:[&_p]:[font-size:14px]",
  reviews:
    "[@layer_r3v]:[background:radial-gradient(ellipse_at_0_100%,#3b205421,transparent_70%)]",
  "review-controls":
    "[@layer_r3w]:flex [@layer_r3w]:[gap:10px] [@layer_r3x]:[&_button]:[border:0] [@layer_r3x]:[&_button]:[color:#e0e1e3] [@layer_r3x]:[&_button]:[background:#181b21] [@layer_r3x]:[&_button]:[border-radius:50%] [@layer_r3x]:[&_button]:[height:38px] [@layer_r3x]:[&_button]:[width:38px] [@layer_r3x]:[&_button]:[font-size:23px] max-[480px]:[@layer_r81]:[&_button]:[width:29px] max-[480px]:[@layer_r81]:[&_button]:[height:29px] max-[480px]:[@layer_r81]:[&_button]:[font-size:18px] max-[480px]:[@layer_r82]:[gap:5px]",
  "review-grid":
    "[@layer_r3y]:grid [@layer_r3y]:[grid-template-columns:repeat(2,1fr)] [@layer_r3y]:[gap:20px] max-[480px]:[@layer_r7z]:[grid-template-columns:1fr]",
  "review-card":
    "[@layer_r3z]:flex [@layer_r3z]:[gap:20px] [@layer_r3z]:[padding:24px] [@layer_r3z]:[border:1px_solid_#3c414a] [@layer_r3z]:[background:#171e2560] [@layer_r3z]:[border-radius:8px] [@layer_r41]:[&_strong]:[font-size:14px] [@layer_r42]:[&_strong_em]:[font-size:12px] [@layer_r43]:[&_p]:[font-size:13px] [@layer_r43]:[&_p]:[margin:4px_0_0] [@layer_r43]:[&_p]:[max-width:365px] max-[800px]:[@layer_r6a]:[padding:18px] max-[800px]:[@layer_r6a]:[gap:12px] max-[480px]:[@layer_r80]:[padding:20px]",
  avatar:
    "[@layer_r40]:[height:45px] [@layer_r40]:[width:45px] [@layer_r40]:[border-radius:50%] [@layer_r40]:[background:linear-gradient(135deg,#93807d,#324554)] [@layer_r40]:grid [@layer_r40]:[place-items:center] [@layer_r40]:shrink-0 [@layer_r40]:[font-size:13px]",
  "review-dots":
    "[@layer_r44]:flex [@layer_r44]:justify-center [@layer_r44]:[gap:11px] [@layer_r44]:[margin-top:22px] [@layer_r45]:[&_button]:[width:7px] [@layer_r45]:[&_button]:[height:7px] [@layer_r45]:[&_button]:[padding:0] [@layer_r45]:[&_button]:[border:1px_solid_#69717b] [@layer_r45]:[&_button]:[background:transparent] [@layer_r45]:[&_button]:[border-radius:50%] [@layer_r46]:[&_.ui-selected]:[background:white] [@layer_r46]:[&_.ui-selected]:[border-color:white]",
  "social-section":
    "[@layer_r47]:[padding:26px_0_15px] [@layer_r47]:[background:linear-gradient(100deg,#161025,#020a0e_65%)]",
  "social-grid":
    "[@layer_r48]:grid [@layer_r48]:[grid-template-columns:repeat(5,minmax(0,1fr))] [@layer_r48]:[gap:12px] [@layer_r48]:[padding:0_10px] max-[800px]:[@layer_r6b]:[grid-template-columns:repeat(3,1fr)] max-[480px]:[@layer_r83]:[gap:7px] max-[480px]:[@layer_r83]:[padding:0_7px]",
  "social-tile":
    "block min-w-0 overflow-hidden rounded-md [&>img]:block [&>img]:w-full [&>img]:h-auto",
  "tile-0":
    "[@layer_r4b]:[background:linear-gradient(135deg,#0a1727,#21317d,#64216b,#045875)]",
  "tile-3":
    "[@layer_r4c]:[background:repeating-linear-gradient(90deg,#123443_0_20px,#0c1826_20px_35px)] [@layer_r4c]:[border:1px_solid_#133d52] [@layer_r4d]:[&>span]:[margin:26px_12px] [@layer_r4d]:[&>span]:[height:130px] [@layer_r4d]:[&>span]:[border:2px_solid_#ff45a5] [@layer_r4d]:[&>span]:[box-shadow:0_0_20px_#df3180,inset_0_0_15px_#df3180] [@layer_r4d]:[&>span]:[color:#ff9fc1] [@layer_r4d]:[&>span]:[text-shadow:0_0_15px_#ff007d] max-[480px]:[@layer_r86]:[&>span]:[height:95px] max-[480px]:[@layer_r86]:[&>span]:[margin:20px_8px]",
  "tile-4":
    "[@layer_r4e]:[background:linear-gradient(135deg,#103048,#3e1e65,#0c2844)] [@layer_r4f]:[&>span]:[color:#f8de45] [@layer_r4f]:[&>span]:[text-shadow:0_0_14px_#5464ff]",
  "store-map":
    "[@layer_r4j]:[height:230px] [@layer_r4j]:[background:#182936] [@layer_r4j]:relative [@layer_r4j]:overflow-hidden [@layer_r4j]:[border:1px_solid_#4b5566] [@layer_r4j]:[border-radius:8px] [@layer_r4j]:block [@layer_r4m]:[&>svg]:absolute [@layer_r4m]:[&>svg]:[left:47%] [@layer_r4m]:[&>svg]:[top:45%] [@layer_r4m]:[&>svg]:[width:35px] [@layer_r4m]:[&>svg]:[height:35px] [@layer_r4m]:[&>svg]:[color:#ff548d] [@layer_r4m]:[&>svg]:[fill:#ff548d33] max-[480px]:[@layer_r89]:[height:220px]",
  "map-roads":
    "[@layer_r4k]:absolute [@layer_r4k]:[inset:-100px] [@layer_r4k]:[background:repeating-linear-gradient(27deg,transparent_0_34px,#82909b69_35px_37px,transparent_38px_70px),repeating-linear-gradient(119deg,transparent_0_25px,#78879461_26px_28px,transparent_29px_55px)] [@layer_r4k]:[transform:rotate(-10deg)]",
  "map-label":
    "[@layer_r4l]:absolute [@layer_r4l]:[top:70px] [@layer_r4l]:[left:35%] [@layer_r4l]:[letter-spacing:4px] [@layer_r4l]:[color:#acb6c2] [@layer_r4l]:[font-size:12px]",
  "map-card":
    "[@layer_r4n]:absolute [@layer_r4n]:[right:12px] [@layer_r4n]:[top:12px] [@layer_r4n]:[padding:15px_25px] [@layer_r4n]:[background:#111820e8] [@layer_r4n]:[border:1px_solid_#56606b] [@layer_r4n]:[border-radius:6px] [@layer_r4n]:flex [@layer_r4n]:flex-col [@layer_r4n]:[font-size:13px] [@layer_r4o]:[&_small]:[color:#b3bdc6] [@layer_r4p]:[&_.ui-stars]:[font-size:11px] [@layer_r4p]:[&_.ui-stars]:[margin-top:8px] [@layer_r4p]:[&_.ui-stars]:[letter-spacing:0]",
  "map-caption":
    "[@layer_r4q]:absolute [@layer_r4q]:[bottom:10px] [@layer_r4q]:[left:12px] [@layer_r4q]:[color:#ddd]",
  "footer-grid":
    "[@layer_r4s]:grid [@layer_r4s]:[grid-template-columns:1.1fr_.7fr_.9fr_1.4fr] [@layer_r4s]:[gap:45px] [@layer_r4s]:[padding-block:35px] [@layer_r4t]:[&_.ui-brand]:items-start [@layer_r4t]:[&_.ui-brand]:[font-size:19px] [@layer_r4u]:[&_.ui-brand_span]:[margin-left:42px] [@layer_r4u]:[&_.ui-brand_span]:[color:white] [@layer_r4v]:[&_p]:[font-size:12px] [@layer_r4v]:[&_p]:[margin-top:15px] [@layer_r4w]:[&_h3]:[font-size:15px] [@layer_r4w]:[&_h3]:[margin-bottom:12px] max-[1100px]:[@layer_r5n]:[gap:25px] max-[800px]:[@layer_r6f]:[grid-template-columns:repeat(2,1fr)] max-[800px]:[@layer_r6f]:[gap:30px] max-[480px]:[@layer_r8a]:[gap:30px_20px] max-[480px]:[@layer_r8b]:[&_.ui-newsletter]:[grid-column:1/-1] max-[480px]:[@layer_r8d]:[&_.ui-brand]:[font-size:16px] max-[480px]:[@layer_r8e]:[&_.ui-brand_span]:[margin-left:30px] max-[480px]:[@layer_r8f]:[&_p]:[font-size:11px]",
  "social-links":
    "[@layer_r4y]:flex [@layer_r4y]:[gap:20px] [@layer_r4y]:font-bold",
  newsletter:
    "[@layer_r4z]:[&_form]:flex [@layer_r50]:[&_input]:[min-width:0] [@layer_r50]:[&_input]:[width:100%] [@layer_r50]:[&_input]:[background:#192027] [@layer_r50]:[&_input]:[border:1px_solid_#28323c] [@layer_r50]:[&_input]:[border-radius:5px_0_0_5px] [@layer_r50]:[&_input]:[padding:12px] [@layer_r50]:[&_input]:[color:white] [@layer_r50]:[&_input]:[font-size:12px] [@layer_r51]:[&_.ui-smoke-button]:[padding:10px_18px] [@layer_r51]:[&_.ui-smoke-button]:[border-radius:5px] [@layer_r51]:[&_.ui-smoke-button]:[font-size:12px] [@layer_r52]:[&>small]:[color:var(--cyan)] [@layer_r52]:[&>small]:block [@layer_r52]:[&>small]:[margin-top:8px] max-[480px]:[@layer_r8g]:[&_form]:[max-width:380px]",
  "footer-bottom":
    "[@layer_r53]:[border-top:1px_solid_#192026] [@layer_r53]:flex [@layer_r53]:justify-between [@layer_r53]:items-center [@layer_r53]:[padding-block:16px] [@layer_r53]:[color:#959ca5] [@layer_r53]:[font-size:11px] max-[480px]:[@layer_r8c]:flex-col max-[480px]:[@layer_r8c]:[gap:14px] max-[480px]:[@layer_r8c]:items-start",
  payments:
    "[@layer_r54]:flex [@layer_r54]:[gap:8px] [@layer_r55]:[&_span]:[font-size:10px] [@layer_r55]:[&_span]:[background:#e5e9f2] [@layer_r55]:[&_span]:[color:#153459] [@layer_r55]:[&_span]:[border-radius:3px] [@layer_r55]:[&_span]:[padding:2px_5px] [@layer_r55]:[&_span]:font-bold",
  "sr-only":
    "[@layer_r56]:[width:1px] [@layer_r56]:[height:1px] [@layer_r56]:overflow-hidden [@layer_r56]:[clip:rect(0,0,0,0)]",
};
function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, pageClasses[name] || ""].join(" "))
    .join(" ");
}






function Icon({ name, ...props }) {
  const paths = {
    arrow: "M4 12h16m-6-6 6 6-6 6",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    headset: "M3 14v-3a9 9 0 0 1 18 0v3M3 12h4v8H3zM17 12h4v8h-4z",
    box: "M3 7l9-5 9 5v10l-9 5-9-5V7m0 0 9 5 9-5m-9 5v10",
    menu: "M3 6h18M3 12h18M3 18h18",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M12 7v6m-3-3h6",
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
      <path d={paths[name] || paths.box} />
    </svg>
  );
}
function ObjectArt({ type }) {
  return (
    <div className={tw(`object-art ${type}`)} aria-hidden="true">
      <span />
      <i />
      <b>{type === "papers" ? "RAW" : ""}</b>
    </div>
  );
}
function Button({ href, children, outline = false }) {
  return (
    <a className={tw(`smoke-button ${outline ? "outline" : ""}`)} href={href}>
      {children}
      <Icon name="arrow" />
    </a>
  );
}
function Heading({ first, accent, text, children }) {
  return (
    <div className={tw("section-heading")}>
      <div>
        <h2>
          {first} <em>{accent}</em>
        </h2>
        {text && <p>{text}</p>}
      </div>
      {children}
    </div>
  );
}
export default function Home() {
  const { storeDetails, directionsUrl } = useStoreDetails();
  useWebsiteContent("homepage");
  const categories = cmsList("homepage", "categories");
  const photos = cmsList("homepage", "photos");
  const instagramImages = cmsList("homepage", "instagramImages");

  const { products, loading, error, retry } = useCatalog();
  const { wishlistIds: wishlist, cartIds: cart, busy: shoppingBusy } = useShopping();
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <div className={tw("smoke-home")} id="home">
      <StoreHeader overlay onSearch={() => setSearch(!search)} cartCount={cart.length} />
      {search && (
        <form
          className={tw("search-bar wrap")}
          onSubmit={(e) => {
            e.preventDefault();
            document
              .getElementById("arrivals")
              .scrollIntoView({ behavior: "smooth" });
          }}
        >
          <input
            aria-label="Search products"
            placeholder={cmsText("homepage", "general.text-1")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className={tw("smoke-button")}>{cmsText("homepage", "general.text-2")}</button>
        </form>
      )}
      <section
        className={tw("hero")}
        style={{ "--hero-image": `url(${cmsImage("homepage", "hero.image-18")})`, paddingTop: 86, marginTop: 0 }}
       hidden={cmsHidden("homepage", "hero")}>
        <div className={tw("hero-haze")} />
        <div className={tw("wrap hero-inner")}>
          <div className={tw("hero-copy")}>
            <span className={tw("handwritten")}>{cmsText("homepage", "hero.text-1")}</span>
            <h1>{cmsText("homepage", "hero.text-2")}<em>{cmsText("homepage", "hero.text-3")}</em>
            </h1>
            <h3>{cmsText("homepage", "hero.text-4")}</h3>
            <p>
              <em>{cmsText("homepage", "hero.text-5")}</em>{cmsText("homepage", "hero.text-6")}</p>
            <div className={tw("button-row")}>
              <Button href={cmsText("homepage", "hero.url-7")}>{cmsText("homepage", "hero.text-8")}</Button>
              <Button href={cmsText("homepage", "hero.url-9")} outline>{cmsText("homepage", "hero.text-10")}</Button>
            </div>
            <div className={tw("perks")}>
              {cmsList("homepage", "hero-items-4").map(([icon, title, subtitle]) => (
                <div key={title}>
                  <Icon name={icon} />
                  <span>
                    <strong>{title}</strong>
                    <small>{subtitle}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className={tw("hero-script handwritten")}>{cmsText("homepage", "hero.text-11")}<br />{cmsText("homepage", "hero.text-12")}<br />{cmsText("homepage", "hero.text-13")}<br />{cmsText("homepage", "hero.text-14")}</div>
          <div className={tw("quality-stamp")}>{cmsText("homepage", "hero.text-15")}<br />
            <strong>{cmsText("homepage", "hero.text-16")}</strong>
            <br />{cmsText("homepage", "hero.text-17")}</div>
        </div>
      </section>
      <section className={tw("wrap section")} id="collections" hidden={cmsHidden("homepage", "collections")}>
        <Heading
          first={cmsText("homepage", "collections.text-1")}
          accent={cmsText("homepage", "collections.text-2")}
          text={cmsText("homepage", "collections.textarea-3")}
        >
          <a className={tw("text-link")} href={cmsText("homepage", "collections.url-4")}>{cmsText("homepage", "collections.text-5")}<Icon name="arrow" />
          </a>
        </Heading>
        <div className={tw("category-grid")}>
          {categories.map(([name, image]) => (
            <a
              href={`/collections/all?category=${encodeURIComponent(name)}`}
              className={tw("category-card")}
              key={name}
            >
              <img
                className={tw("category-image")}
                src={image}
                alt={name}
                width={360}
                height={336}
                loading="lazy"
              />
              <div className={tw("category-caption")}>
                <h3>{name}</h3>
                <span className={tw("circle-arrow")} aria-hidden="true">
                  <Icon name="arrow" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
      <section
        className={tw("feature")}
        id="featured"
        style={{ "--feature-banner": `url(${cmsImage("homepage", "featured.image-11")})` }}
       hidden={cmsHidden("homepage", "featured")}>
        <div className={tw("wrap feature-inner")}>
          <div>
            <span className={tw("eyebrow")}>{cmsText("homepage", "featured.text-1")}</span>
            <h2>{cmsText("homepage", "featured.text-2")}<br />{cmsText("homepage", "featured.text-3")}</h2>
            <p>{cmsText("homepage", "featured.text-4")}<br />{cmsText("homepage", "featured.text-5")}</p>
            <Button href={cmsText("homepage", "featured.url-6")}>{cmsText("homepage", "featured.text-7")}</Button>
          </div>
          <div className={tw("featured-art")}>
            <span className={tw("handwritten")}>{cmsText("homepage", "featured.text-8")}<br />{cmsText("homepage", "featured.text-9")}<br />{cmsText("homepage", "featured.text-10")}</span>
          </div>
          <div className={tw("feature-benefits")}>
            {cmsList("homepage", "featured-items-5").map(([title, text]) => (
              <div key={title}>
                <span className={tw("circle-arrow")}>
                  <Icon name="shield" />
                </span>
                <p>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={tw("wrap section")} id="arrivals" hidden={cmsHidden("homepage", "arrivals")}>
        <Heading first={cmsText("homepage", "arrivals.text-1")} accent={cmsText("homepage", "arrivals.text-2")}>
          <a className={tw("text-link")} href={cmsText("homepage", "arrivals.url-3")}>{cmsText("homepage", "arrivals.text-4")}<Icon name="arrow" />
          </a>
        </Heading>
        <div className={tw("product-grid")}>
          {products
            .filter(({ name }) =>
              name.toLowerCase().includes(query.toLowerCase()),
            )
            .slice(0, 8).map((item) => { const { name, price, image } = item; return (
              <article className={tw("product-card")} key={name}>
                <div className={tw("product-image")}>
                  {image ? <img src={image} alt={name} loading="lazy" className="h-full w-full object-contain" /> : <ObjectArt type="vape" />}
                  <button
                    className={tw(
                      wishlist.includes(item.id) ? "wish active" : "wish",
                    )}
                    aria-label={`${wishlist.includes(item.id) ? "Remove" : "Save"} ${name} ${wishlist.includes(item.id) ? "from" : "to"} wishlist`}
                    aria-pressed={wishlist.includes(item.id)}
                    onClick={() => { toggleWishlist(item.id); }}
                  >
                    <Icon name="heart" />
                  </button>
                </div>
                <div className={tw("product-details")}>
                  <h3><Link to={productPath(item)}>{name}</Link></h3>
                  <p className="text-xs text-[#9bb3c9]">{item.inStock ? "In stock" : "Out of stock"}</p>
                  <strong className={tw("price")}>${price.toFixed(2)}</strong>
                  <button
                    className={tw("add-cart")}
                    disabled={!item.inStock || shoppingBusy}
                    onClick={() => { addCart(item.id); }}
                  >
                    <Icon name="cart" />
                    {cart.includes(item.id) ? "Add Another" : "Add to Cart"}
                  </button>
                </div>
              </article>
            ); })}
        </div>
        {loading && <p role="status">{cmsText("homepage", "arrivals.text-5")}</p>}
        {error && <p role="alert">{error} <button onClick={retry}>{cmsText("homepage", "arrivals.text-6")}</button></p>}
        {!loading && !error && !products.some(({ name }) =>
          name.toLowerCase().includes(query.toLowerCase()),
        ) && <p>{cmsText("homepage", "arrivals.text-7")}</p>}
        <p className={tw("sr-only")} aria-live="polite">
          {cart.length}{cmsText("homepage", "arrivals.text-8")}</p>
      </section>
      <section
        className={tw("story")}
        id="story"
        style={{ "--story-image": `url(${cmsImage("homepage", "story.image-10")})` }}
       hidden={cmsHidden("homepage", "story")}>
        <div className={tw("wrap")}>
          <div className={tw("story-copy")}>
            <h2>
              <span>{cmsText("homepage", "story.text-1")}</span>
              <br />{cmsText("homepage", "story.text-2")}</h2>
            <p>{cmsText("homepage", "story.text-3")}<br />{cmsText("homepage", "story.text-4")}<br />{cmsText("homepage", "story.text-5")}<br />{cmsText("homepage", "story.text-6")}<br />{cmsText("homepage", "story.text-7")}</p>
            <Button href={cmsText("homepage", "story.url-8")}>{cmsText("homepage", "story.text-9")}</Button>
          </div>
        </div>
      </section>
      <section className={tw("culture wrap")} id="culture" hidden={cmsHidden("homepage", "culture")}>
        <div
          className={tw("culture-photo")}
          style={{ backgroundImage: `url(${cmsImage("homepage", "culture.image-3")})` }}
        >
          <span className={tw("handwritten")}>{cmsText("homepage", "culture.text-1")}<br />{cmsText("homepage", "culture.text-2")}</span>
        </div>
        <div className={tw("culture-copy")}>
          <h2>{cmsText("homepage", "culture.text-4")}<em>{cmsText("homepage", "culture.text-5")}</em>
          </h2>
          <p>{cmsText("homepage", "culture.text-6")}<br />{cmsText("homepage", "culture.text-7")}<br />{cmsText("homepage", "culture.text-8")}</p>
          <Button href={cmsText("homepage", "culture.url-9")}>{cmsText("homepage", "culture.text-10")}</Button>
        </div>
        <a
          className={tw("culture-tips")}
          href={cmsText("homepage", "culture.url-11")}
          style={{ backgroundImage: `url(${photos.hero})` }}
        >{cmsText("homepage", "culture.text-12")}<br />{cmsText("homepage", "culture.text-13")}<br />{cmsText("homepage", "culture.text-14")}<br />{cmsText("homepage", "culture.text-15")}<Icon name="arrow" />
        </a>
      </section>
      <section className={tw("social-section")} hidden={cmsHidden("homepage", "social-section")}>
        <div className={tw("wrap")}>
          <Heading
            first={cmsText("homepage", "social-section.text-1")}
            accent={cmsText("homepage", "social-section.text-2")}
            text={cmsText("homepage", "social-section.textarea-3")}
          >
            <a
              className={tw("text-link")}
              href={cmsText("homepage", "social-section.url-4")}
              target="_blank"
              rel="noreferrer"
            >{cmsText("homepage", "social-section.text-5")}</a>
          </Heading>
        </div>
        <div className={tw("social-grid")}>
          {instagramImages.map((image, i) => (
            <div key={image} className={tw("social-tile")}>
              <img
                src={image}
                alt={`Layla Smokeshop Instagram photo ${i + 1}`}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </section>
      <section className={tw("store wrap section")} id="store" hidden={cmsHidden("homepage", "store")}>
        <div>
          <h2>{cmsText("homepage", "store.text-1")}<em>{cmsText("homepage", "store.text-2")}</em>
          </h2>
          <h3>{cmsText("homepage", "store.text-3")}</h3>
          <p>
            {storeDetails.address}
            <br />{storeDetails.hours}</p>
          <Button href={directionsUrl}>{cmsText("homepage", "store.text-5")}</Button>
        </div>
        <div className={tw("store-map")}>
          <iframe
            title={cmsText("homepage", "store.text-6")}
            src={`https://maps.google.com/maps?q=${encodeURIComponent(storeDetails.address)}&output=embed`}
            className="block h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </section>
    </div>
  );
}
