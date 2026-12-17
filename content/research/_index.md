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

<p>It is a well&#8209;known fact that 1&#8209;topoi encode the logic of sets, so it is reasonable to wonder whether ∞&#8209;topoi also encode a certain kind of logic. A first obstruction is that identities and compositions in ∞&#8209;categories are defined only up to coherent homotopy. Without strict equality, we cannot define an actual logic on ∞&#8209;categories as we did for 1&#8209;categories.</p>

<p>For an ∞&#8209;topos 𝒯<sub>∞</sub>, it is a well&#8209;known fact that there exists a model category ℳ (which is, moreover, a type&#8209;theoretic model topos) such that its localization at weak equivalences is 𝒯<sub>∞</sub>. Therefore, we can study the internal logic of ℳ, and we will say that ℳ presents 𝒯<sub>∞</sub>. It is almost straightforward that it has all the structure necessary to encode all axioms of Homotopy Type Theory with the exception of the Univalence Axiom (and some higher inductive types).</p>

<p>In 2019, Michael Shulman proved in <a href="https://arxiv.org/abs/1904.07004">[Shu19]</a> that type&#8209;theoretic model topoi satisfy the Axiom of Univalence and have strict univalent universes classifying fibrations that correspond to λ&#8209;small morphisms of 𝒯<sub>∞</sub> for every inaccessible cardinal λ greater than a fixed regular cardinal <i>k</i>. What remains unproven is whether these models are canonical and whether their internal logic is independent of the choice of the model. Our work aims to prove a result in this direction.</p>

{{< anim "universe" "Univalent universes: an animated sketch." >}}

<p>Π&#8209;tribes are the best candidates among categories with enough structure to model all axioms of Homotopy Type Theory with the exception of Higher Inductive Types and the Univalence Axiom. Moreover, the subcategory of fibrant objects of a type&#8209;theoretic model topos is a Π&#8209;tribe. We will consider them as the main candidates for presentations of 𝒯<sub>∞</sub>.</p>

<p>In 2026, El Mehdi Cherradi proved in <a href="https://arxiv.org/abs/2509.03371">[Che26]</a> the following theorem:</p>

<div class="thm"><p><span class="thm-head">Theorem 1.1</span> (<a href="https://arxiv.org/abs/2509.03371">[Che26]</a>, Theorem 4.11). Let LCC denote the ∞&#8209;category of locally cartesian closed categories with finite limits. Let us consider the following functor:</p>
<p class="dmath">Tribes<sub>Π,Σ,id</sub> → LCC</p>
<p>that sends a Π&#8209;tribe to its localization at homotopy equivalences. We say that a morphism of tribes is a DK&#8209;equivalence if it is sent to an equivalence of ∞&#8209;categories by <i>L</i>. Then <i>L</i> induces an equivalence of ∞&#8209;categories</p>
<p class="dmath">Tribes<sub>Π,Σ,id</sub>[W<sub>DK</sub><sup>−1</sup>] ≃ LCC.</p></div>

<p>This theorem lets us introduce the main results of my most recent work. Let Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>) be the following fibre:</p>

<div class="cd" role="img" aria-label="Pullback square: the fibre of L over the point {T∞}">
<span>Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>)</span><span class="cd-h">⟶</span><span>Tribes<sub>Π,Σ,id</sub></span>
<span class="cd-v">↓</span><span class="cd-pb">⌟</span><span class="cd-v">↓<i class="cd-lab">L</i></span>
<span>{𝒯<sub>∞</sub>}</span><span class="cd-h">⟶</span><span>LCC</span>
</div>

<p>and let Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>) be its subcategory whose objects are tribes with strict univalent universes that classify λ&#8209;small fibrations for every inaccessible cardinal λ ≥ <i>k</i>, where <i>k</i> is a fixed regular cardinal. Let the morphisms of Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>) be the morphisms of tribes that preserve the strict universes. The aim of my most recent work is to prove the following theorem:</p>

<div class="thm"><p><span class="thm-head">Theorem 1.2</span> (Comparison of presentations, Theorem 5.4). Let 𝒯<sub>∞</sub> be a Grothendieck ∞&#8209;topos. Write</p>
<p class="dmath">ℬ = Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>),&emsp; 𝒜 = Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>).</p>
<p>The inclusion 𝒜 → ℬ is a DK&#8209;equivalence.</p></div>

<p>In particular, Tribes<sub>Π,Σ,id</sub>(𝒯<sub>∞</sub>)[W<sub>DK</sub><sup>−1</sup>] ≃ ∗, so we also have Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(𝒯<sub>∞</sub>)[W<sub>DK</sub><sup>−1</sup>] ≃ ∗.</p>

<p>Another purpose of my most recent work is to develop a theory for tribes with up&#8209;to&#8209;homotopy Π&#8209;types (Appendix A).</p>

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
