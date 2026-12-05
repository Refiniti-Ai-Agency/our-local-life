/* "Is this a connection you'd like to make?" block, added to the bottom of every page.
   Requests go to HighLevel as form_type connection_request. Dustin approves every intro before anyone is connected. */
(function () {
  var people = window.OLL_CONNECTIONS || [];
  if (!people.length || document.getElementById("oll-connect")) return;
  var path = location.pathname.toLowerCase();
  var pre = (people.filter(function (p) { return p.paths.some(function (k) { return path.indexOf(k) > -1; }); })[0] || {}).id || "";
  var css = "#oll-connect{background:#111;color:#fff;padding:72px 20px;font-family:Inter,system-ui,sans-serif}" +
    "#oll-connect .w{max-width:1040px;margin:0 auto;display:grid;grid-template-columns:.9fr 1.1fr;gap:48px;align-items:start}" +
    "#oll-connect .k{font-size:12px;letter-spacing:.28em;text-transform:uppercase;color:#DED9D5}" +
    "#oll-connect h2{font:400 clamp(28px,4vw,40px)/1.15 'Playfair Display',Georgia,serif;margin:14px 0 16px;color:#fff}" +
    "#oll-connect p{color:rgba(255,255,255,.75);line-height:1.6;margin:0 0 12px}" +
    "#oll-connect form{background:#fff;color:#111;border-radius:8px;padding:26px}" +
    "#oll-connect label{display:block;font-size:13px;color:#6b6661;margin-bottom:14px}" +
    "#oll-connect input,#oll-connect select,#oll-connect textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px 14px;border:1px solid #d6d0ca;border-radius:4px;font:400 16px Inter,sans-serif;color:#111;background:#fff}" +
    "#oll-connect .r{display:grid;grid-template-columns:1fr 1fr;gap:12px}" +
    "#oll-connect .c{display:flex;gap:10px;font-size:12px;line-height:1.5}#oll-connect .c input{width:auto;margin-top:3px}" +
    "#oll-connect button{width:100%;padding:15px;border:0;border-radius:999px;background:#111;color:#fff;font:500 14px Inter,sans-serif;letter-spacing:.06em;cursor:pointer}" +
    "@media(max-width:820px){#oll-connect .w,#oll-connect .r{grid-template-columns:1fr}}";
  var opts = people.map(function (p) { return '<option value="' + p.id + '"' + (p.id === pre ? " selected" : "") + ">" + p.name + " · " + p.tag + "</option>"; }).join("");
  var sec = document.createElement("section");
  sec.id = "oll-connect";
  sec.innerHTML = "<style>" + css + "</style>" +
    '<div class="w"><div><span class="k">Make a connection</span><h2>Is this a connection you’d like to make?</h2>' +
    "<p>Our Local Life exists to connect good people in the Valley. Tell us who you’d like to meet and why. We’ll personally review it and send you both a friendly intro.</p>" +
    '<p style="font-size:14px;color:rgba(255,255,255,.55)">Free. No pressure. Every intro is reviewed by our team before it’s sent.</p></div>' +
    '<form data-form-type="connection_request" data-invalid="Please add your name, email, who you’d like to meet, and check the consent box." data-success="Thank you. We’ll review your request and send the intro personally." novalidate>' +
    '<label>Who would you like to meet?<select name="guest" required><option value="">Choose someone</option>' + opts + '<option value="team">Someone else / the Our Local Life team</option></select></label>' +
    '<label>What about?<select name="interest" required><option value="">Choose one</option></select></label>' +
    '<div class="r"><label>First name<input name="firstName" autocomplete="given-name" required></label><label>Last name<input name="lastName" autocomplete="family-name"></label></div>' +
    '<div class="r"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label></div>' +
    '<label>Anything we should know? (optional)<textarea name="message" rows="3"></textarea></label>' +
    '<input type="hidden" name="guest_name"><input type="hidden" name="reel">' +
    '<label class="c"><input type="checkbox" name="consent" value="yes" required><span>I agree to be contacted by Our Local Life by email, phone or text about my request. Reply STOP to opt out. See our <a href="/privacy.html">privacy policy</a>.</span></label>' +
    '<button type="submit">Request the intro</button></form></div>';
  var anchor = document.querySelector("footer");
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor); else document.body.appendChild(sec);
  var f = sec.querySelector("form"), g = f.elements.guest, t = f.elements.interest;
  function fill() {
    var p = people.filter(function (x) { return x.id === g.value; })[0];
    var list = (p ? p.offers : []).concat(["Just want to chat and connect"]);
    t.innerHTML = '<option value="">Choose one</option>' + list.map(function (o) { return "<option>" + o + "</option>"; }).join("");
    f.elements.guest_name.value = p ? p.name : (g.value === "team" ? "Our Local Life team" : "");
  }
  g.addEventListener("change", fill); fill();
  var q = new URLSearchParams(location.search); f.elements.reel.value = q.get("reel") || q.get("utm_content") || "";
})();
