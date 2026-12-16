---
title: "Research"
description: "Higher category theory, higher topoi and homotopy type theory."
---

My research is in **higher category theory**, with an eye towards **algebraic geometry**.
At the moment I am interested in the **internal semantics of higher topoi** and in
**homotopy type theory** as a language for reasoning inside them. I approach most
topics from a heavily categorical point of view.

<div class="areas">
  <div class="area">
    <p class="area-title">∞-topoi and their internal logic</p>
    <p>How a higher topos can be presented by a strict model, and what logic that model carries.</p>
  </div>
  <div class="area">
    <p class="area-title">Homotopy type theory and univalent universes</p>
    <p>Strict univalent universes, and why their choice does not depend on the model.</p>
  </div>
  <div class="area">
    <p class="area-title">Higher algebra and derived algebraic geometry</p>
    <p>Stable ∞-categories and tensor-triangulated categories, to study a scheme through its derived category.</p>
  </div>
</div>

## Univalent universes and the internal semantics of ∞-topoi

<div class="paper-intro">

<p>It is a well-known fact that 1&#8209;topoi encode the logic of sets, so it is reasonable to wonder whether ∞&#8209;topoi also encode a certain kind of logic. One first obstruction is the fact that identities of ∞&#8209;categories are only defined up to a coherent homotopy and not a strict equality; therefore we cannot define an actual logic on ∞&#8209;categories as we did for 1&#8209;categories.</p>

<p>For an ∞&#8209;topos 𝒯<sub>∞</sub> it is a well-known fact that there exists a type&#8209;theoretic model topos ℳ (which is a Cisinski model category) such that its localization at weak equivalences is 𝒯<sub>∞</sub>. Therefore we can study the internal logic of ℳ, and we will say that ℳ presents 𝒯<sub>∞</sub>. It is almost straightforward that it has all the structure necessary to encode all axioms of Homotopy Type Theory, with the exception of Higher Inductive Types and the Univalence Axiom.</p>

<p>In 2019 Michael Shulman proved in <a href="https://arxiv.org/abs/1904.07004">[Shu19]</a> that type&#8209;theoretic model topoi satisfy the Axiom of Univalence and have strict univalent universes classifying fibrations that correspond to λ&#8209;small morphisms of 𝒯<sub>∞</sub>, for every inaccessible cardinal λ bigger than a fixed regular cardinal <i>k</i>. What remains unproven is whether these models are canonical, and whether their internal logic is independent of the choice of the model. Our work aims to prove a result in this direction.</p>

{{< anim "universe" "Univalent universes: an animated sketch." >}}

<p>Π&#8209;tribes are the best candidate of categories that have enough structure to model all axioms of Homotopy Type Theory, with the exception of Higher Inductive Types and the Univalence Axiom, and the subcategory of fibrant objects of a type&#8209;theoretic model topos forms a Π&#8209;tribe. We will consider them as the main candidate of presentations of 𝒯<sub>∞</sub>.</p>

<p>In 2026 El Mehdi Cherradi proved in <a href="https://arxiv.org/abs/2509.03371">[Che26]</a> the following theorem:</p>

<div class="thm"><p><span class="thm-head">Theorem 1.1</span> (<a href="https://arxiv.org/abs/2509.03371">[Che26]</a>, Theorem 4.12). Let LCC denote the ∞-category of locally cartesian closed categories with finite limits. Consider the functor</p>
<p class="dmath">Tribes<sub>Π,Σ,id</sub> → LCC</p>
<p>that sends a Π&#8209;tribe to its localization at homotopy equivalences. We say that a morphism of tribes is a DK&#8209;equivalence if it is sent to an equivalence of ∞&#8209;categories through <i>L</i>. Then <i>L</i> induces an equivalence of ∞&#8209;categories</p>
<p class="dmath">Tribes<sub>Π,Σ,id</sub>[W<sub>DK</sub><sup>−1</sup>] ≃ LCC.</p></div>

<p>This theorem lets us introduce the main results of my most recent work. Let Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>) be the following fibre:</p>

<div class="cd" role="img" aria-label="Pullback square: the fibre of L over the point {T∞}">
<span>Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>)</span><span class="cd-h">⟶</span><span>Tribes<sub>Π,Σ,id</sub></span>
<span class="cd-v">↓</span><span class="cd-pb">⌟</span><span class="cd-v">↓<i class="cd-lab">L</i></span>
<span>{𝒯<sub>∞</sub>}</span><span class="cd-h">⟶</span><span>LCC</span>
</div>

<p>and let Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>) be its subcategory whose objects are the tribes with strict univalent universes that classify λ&#8209;small fibrations for any inaccessible cardinal λ ≥ <i>k</i>, for a fixed regular cardinal <i>k</i>. Let the morphisms of Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>) be the morphisms of tribes that preserve the strict universes. The scope of my most recent work is to prove the following theorem:</p>

<div class="thm"><p><span class="thm-head">Theorem 1.2</span> (Comparison of presentations, Theorem 5.4). Let 𝒯<sub>∞</sub> be a Grothendieck ∞&#8209;topos. Write</p>
<p class="dmath">ℬ = Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>),&emsp; 𝒜 = Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>).</p>
<p>The inclusion 𝒜 → ℬ is a DK&#8209;equivalence.</p></div>

<p>In particular Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>)[W<sub>DK</sub><sup>−1</sup>] ≃ ∗, so also Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>)[W<sub>DK</sub><sup>−1</sup>] ≃ ∗.</p>

<p>Another purpose of my most recent work is to develop a theory for tribes with up&#8209;to&#8209;homotopy Π&#8209;types (Appendix A). This idea was introduced in [Riv25] (Michele Riva, <i>A type theory for synthetic categories</i>, ALGANT master's thesis, 2025), and we adapt it to our context.</p>

<p class="disclaimer"><span class="thm-head">Disclaimer.</span> I became aware that a more general result had been published very recently <a href="https://arxiv.org/abs/2612.00624">[Mar26]</a>. I am still reading it and assessing whether my most recent work contains independent contributions. Since some approaches seem to differ and I devoted a month to this project, I have decided to publish it anyway in the hope that it may be useful to others. Furthermore, my most recent work was developed independently.</p>

</div>

My most recent work extends my master's thesis, written with Prof. Denis-Charles Cisinski, where I show
that as long as the model is reasonable (a Cisinski model category) the strict univalent
universes of a fixed size form a **contractible space of choices**. The thesis also gives
an alternative construction of Shulman's universe that avoids simplicial structures.

[Preprint (PDF)](/publications/tribes-universes-contractible.pdf) ·
[Thesis (PDF)](/publications/Thesis.pdf) · [Slides](/research/thesis-slides.pdf) ·
[Publications](/publications/)

## Other interests

Stable ∞-categories and higher algebra in derived algebraic geometry, and
tensor-triangulated categories. See the
[seminar notes](/seminars/) for some of the material I have worked through.
