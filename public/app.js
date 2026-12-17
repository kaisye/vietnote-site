// Pricing from Supabase, the visitor's OS first among download buttons, and the release version.
(() => {
  const config = window.VIETNOTE
  const vnd = amount => `${new Intl.NumberFormat('vi-VN').format(amount)}đ`
  const hours = value => `${Number(value).toLocaleString('vi-VN')} giờ`
  const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear() })

  // Windows and Linux visitors see their button first and highlighted.
  const agent = navigator.userAgent
  const os = /Windows/i.test(agent) ? 'windows' : /Linux/i.test(agent) && !/Android/i.test(agent) ? 'linux' : null
  if (os) {
    document.querySelectorAll('[data-downloads]').forEach(row => {
      const mac = row.querySelector('[data-os="mac"]'), mine = row.querySelector(`[data-os="${os}"]`)
      if (!mac || !mine) return
      mac.classList.replace('btn-primary', 'btn-ghost'); mine.classList.replace('btn-ghost', 'btn-primary')
      row.prepend(mine)
    })
  }

  // On a phone, its own app comes first: the phone row moves above the desktop downloads.
  const phone = /iPhone|iPod/i.test(agent) ? 'ios' : /Android/i.test(agent) ? 'android' : null
  if (phone) {
    document.querySelectorAll('[data-mobile-downloads]').forEach(row => {
      const mine = row.querySelector(`[data-os="${phone}"]`)
      if (mine) row.prepend(mine)
      row.parentElement.querySelector('[data-downloads]')?.before(row)
    })
  }

  // Signup bonus from Supabase (app_settings), so it changes without a deploy.
  const rpc = name => fetch(`${config.supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${config.supabaseAnonKey}`, 'Content-Type': 'application/json' },
    body: '{}',
  }).then(response => response.ok ? response.json() : Promise.reject(response.status))

  if (config && document.querySelector('[data-signup-bonus]')) {
    rpc('signup_bonus_minutes').then(minutes => {
      if (!Number.isInteger(minutes) || minutes <= 0) return
      document.querySelectorAll('[data-signup-bonus]').forEach(el => { el.textContent = `${minutes} phút` })
    }).catch(() => {})
  }

  // Real totals from Supabase, already rounded down to the hundred. Each one shows only
  // once it is large enough to mean something; until then the line stays hidden.
  const stats = document.querySelector('[data-stats]')
  if (config && stats) {
    rpc('public_stats').then(totals => {
      const shown = [['users', 100, 'người dùng'], ['downloads', 1000, 'lượt tải']]
        .filter(([key, min]) => Number.isInteger(totals?.[key]) && totals[key] >= min)
        .map(([key, , label]) => `<b>${totals[key].toLocaleString('vi-VN')}+</b> ${label}`)
      if (!shown.length) return
      stats.innerHTML = shown.join(' · ')
      stats.hidden = false
    }).catch(() => {})
  }

  // Light by default; the toggle remembers the choice for this browser.
  const toggle = document.getElementById('theme-toggle')
  if (toggle) toggle.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark'
    if (dark) document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111014' : '#fbfbfc'
    try { localStorage.setItem('vietnote.theme', dark ? 'dark' : 'light') } catch {}
  })

  // Downloading: the installer keeps downloading while that OS's install video (if any) plays.
  document.querySelectorAll('dialog.guide[data-os]').forEach(guide => {
    if (typeof guide.showModal !== 'function') return
    const video = guide.querySelector('video')
    document.querySelectorAll(`[data-downloads] [data-os="${guide.dataset.os}"]`).forEach(link => link.addEventListener('click', () => {
      document.querySelectorAll('video').forEach(v => { if (v !== video) v.pause() })
      guide.showModal()
      if (!video) return
      video.currentTime = 0
      video.play().catch(() => {})
    }))
    guide.addEventListener('click', event => {
      const box = guide.getBoundingClientRect()
      const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
      if ((event.target === guide && outside) || event.target.closest('[data-close]')) guide.close()
    })
    guide.addEventListener('close', () => video?.pause())
  })

  // Opened inside Zalo, Facebook, Messenger, TikTok… on Android: their browser refuses the APK
  // ("định dạng tập tin không được hỗ trợ"). Ask Android to open the link in a real browser,
  // and say how to do it by hand in case the app blocks that.
  const inApp = /Android/i.test(agent) && /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|musical_ly|Bytedance|TikTok|; wv\)/i.test(agent)
  const apkLinks = document.querySelectorAll('a[href="/download/android"]')
  if (inApp && apkLinks.length) {
    const url = new URL('/download/android', location.href)
    const help = document.createElement('dialog')
    help.className = 'guide'
    help.setAttribute('aria-labelledby', 'apk-help-title')
    help.innerHTML = `
      <button class="guide-close" type="button" data-close aria-label="Đóng">×</button>
      <h2 id="apk-help-title" style="padding: 0 36px">Mở bằng trình duyệt để tải</h2>
      <p class="section-lead">Trình duyệt trong ứng dụng này không cho tải tệp cài Android.</p>
      <ol class="install-steps">
        <li>Bấm <b>⋮</b> hoặc <b>···</b> ở góc trên bên phải.</li>
        <li>Chọn <b>Mở bằng trình duyệt</b> (hoặc <b>Mở trong Chrome</b>).</li>
        <li>Bấm <b>Android</b> lần nữa để tải <b>VietNote.apk</b>.</li>
      </ol>
      <p class="fine">Hoặc <a href="#" data-copy>sao chép link tải</a> rồi dán vào Chrome.</p>`
    document.body.append(help)
    const copy = help.querySelector('[data-copy]')
    copy.addEventListener('click', event => {
      event.preventDefault()
      navigator.clipboard?.writeText(url.href).then(() => { copy.textContent = 'đã sao chép link tải' }).catch(() => {})
    })
    help.addEventListener('click', event => {
      if (event.target === help || event.target.closest('[data-close]')) help.close()
    })
    apkLinks.forEach(link => link.addEventListener('click', event => {
      event.preventDefault()
      if (typeof help.showModal === 'function') help.showModal()
      else help.setAttribute('open', '')
      location.href = `intent://${url.host}${url.pathname}#Intent;scheme=https;action=android.intent.action.VIEW;end`
    }))
  }

  const pricing = document.querySelector('[data-pricing]')
  if (pricing && config) {
    rpc('credit_offers').catch(() => []).then(offers => {
      pricing.insertAdjacentHTML('beforeend', offers.map(offer => {
        const total = Number(offer.hours) + Number(offer.bonus_hours)
        const perHour = Math.round(offer.price_vnd / total / 100) * 100
        const ends = offer.promo_ends_at ? `<span class="ends">Đến hết ${new Date(offer.promo_ends_at).toLocaleDateString('vi-VN')}</span>` : ''
        return `<article class="plan ${offer.highlight ? 'highlight' : ''}">
          ${offer.promo_label ? `<span class="tag">${escape(offer.promo_label)}</span>` : offer.highlight ? '<span class="tag">Phổ biến</span>' : ''}
          <h3>${escape(offer.name)}</h3>
          ${offer.original_price_vnd ? `<s>${vnd(offer.original_price_vnd)}</s>` : ''}
          <p class="price">${vnd(offer.price_vnd)}</p>
          <p class="plan-hours">${hours(offer.hours)}${Number(offer.bonus_hours) > 0 ? ` <em>+ tặng ${hours(offer.bonus_hours)}</em>` : ''}</p>
          <p class="plan-note">≈ ${vnd(perHour)} / giờ</p>
          ${ends}
        </article>`
      }).join(''))
    }).catch(() => {})
  }
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // With a mouse: the pointer drops tiny twinkling sparks, like a wand.
  if (!calm && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const canvas = document.createElement('canvas')
    canvas.className = 'wand'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.append(canvas)
    const ctx = canvas.getContext('2d')
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    // Deeper tones on the light page; on the dark one, paler tones that add up into a glow.
    const COLORS = ['255, 111, 170', '232, 40, 124', '200, 60, 210', '245, 170, 50']
    const COLORS_DARK = ['255, 140, 190', '255, 205, 230', '225, 150, 255', '255, 210, 120']
    const sparks = []
    let frame = 0, last = null
    const star = (x, y, r) => {
      ctx.beginPath()
      ctx.moveTo(x, y - r * 2)
      ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2)
      ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2)
      ctx.fill()
    }
    const draw = now => {
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      ctx.globalCompositeOperation = document.documentElement.dataset.theme === 'dark' ? 'lighter' : 'source-over'
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i], age = (now - s.born) / s.life
        if (age >= 1) { sparks.splice(i, 1); continue }
        s.x += s.vx; s.y += s.vy; s.vy += .012
        const alpha = (1 - age) * (.55 + .45 * Math.sin(now / 55 + s.phase))
        ctx.fillStyle = ctx.shadowColor = `rgba(${s.color}, ${alpha})`
        ctx.shadowBlur = 6
        if (s.star) star(s.x, s.y, s.size * (1 - age * .5))
        else { ctx.beginPath(); ctx.arc(s.x, s.y, s.size * .6 * (1 - age * .4), 0, Math.PI * 2); ctx.fill() }
      }
      ctx.shadowBlur = 0
      frame = sparks.length ? requestAnimationFrame(draw) : 0
    }
    document.addEventListener('pointermove', event => {
      const x = event.clientX, y = event.clientY
      // More sparks the faster the pointer moves, scattered along the stretch it just covered.
      const count = last ? Math.min(4, Math.floor(Math.hypot(x - last.x, y - last.y) / 14) + (Math.random() < .5 ? 1 : 0)) : 1
      for (let i = 0; i < count && sparks.length < 140; i++) {
        const k = Math.random()
        sparks.push({
          x: last ? last.x + (x - last.x) * k : x, y: last ? last.y + (y - last.y) * k : y,
          vx: (Math.random() - .5) * .6, vy: Math.random() * .4 + .1,
          born: performance.now(), life: 500 + Math.random() * 600, size: 1.2 + Math.random() * 2.4,
          color: (document.documentElement.dataset.theme === 'dark' ? COLORS_DARK : COLORS)[Math.floor(Math.random() * 4)], star: Math.random() < .45, phase: Math.random() * 6.3,
        })
      }
      last = { x, y }
      if (!frame) frame = requestAnimationFrame(draw)
    }, { passive: true })
    document.documentElement.addEventListener('pointerleave', () => { last = null })
  }


  // Frosted nav once the page leaves the top.
  const nav = document.getElementById('nav')
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
  }

  // Sections rise in as they enter the view; siblings revealed together are staggered.
  const revealed = document.querySelectorAll('[data-reveal]')
  if ('IntersectionObserver' in window && !calm) {
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
        entry.target.style.setProperty('--delay', `${Math.min(index, 5) * 80}ms`)
        entry.target.classList.add('in')
        observer.unobserve(entry.target)
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 })
    revealed.forEach(el => observer.observe(el))
  } else revealed.forEach(el => el.classList.add('in'))

  // The marquee scrolls half its width, so its items are repeated once.
  document.querySelectorAll('[data-marquee] ul').forEach(list => {
    Array.from(list.children).forEach(item => { const copy = item.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); list.append(copy) })
  })

  // Hero demo: a meeting in three languages, transcribed and summarised as it happens.
  const demo = document.querySelector('.demo')
  const lines = demo?.querySelector('[data-demo-lines]'), points = demo?.querySelector('[data-demo-points]')
  // The phone in front of the laptop records the same meeting: each finished line, and the time.
  const phoneLines = document.querySelector('[data-phone-lines]'), phoneTime = document.querySelector('[data-phone-time]')
  if (demo && lines && points) {
    const people = { Sarah: '#2f9e8f', Minh: '#c42cb8', Linh: '#d81e73' }
    const script = [
      { who: 'Sarah', at: '00:12', text: 'Can we lock the launch date for the mobile app?', vi: 'Mình chốt ngày ra mắt app mobile nhé?' },
      { who: 'Minh', at: '00:31', text: 'Bản beta cần thêm một tuần để sửa lỗi thanh toán.' },
      { point: 'Ý CHÍNH', text: 'Ra mắt app mobile lùi một tuần để sửa lỗi thanh toán.' },
      { who: 'Sarah', at: '00:48', text: 'Marketing can start the campaign on the 20th.', vi: 'Marketing có thể chạy chiến dịch từ ngày 20.' },
      { who: 'Linh', at: '01:05', text: 'Chốt ra mắt ngày 25. Minh gửi bản build trước thứ Sáu nhé.' },
      { point: 'QUYẾT ĐỊNH', text: 'Ra mắt ngày 25/10, chiến dịch marketing bắt đầu từ 20/10.' },
      { task: 'Minh', text: 'Gửi bản build đã sửa lỗi thanh toán', due: 'Hạn: thứ Sáu' },
      { task: 'Sarah', text: 'Chuẩn bị chiến dịch ra mắt', due: 'Hạn: 20/10' },
    ]
    const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node }
    const tick = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>'
    let visible = false
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe(demo)
    const wait = ms => new Promise(resolve => {
      const started = performance.now()
      const step = () => (visible && !document.hidden && performance.now() - started >= ms) ? resolve() : setTimeout(step, 60)
      step()
    })
    const add = async (item, instant) => {
      if (item.who) {
        const line = el('div', 'line'), head = el('div', 'line-head'), who = el('span', 'who', item.who[0]), text = el('div', 'line-text')
        who.style.background = people[item.who]
        head.append(who, el('b', '', item.who), el('span', '', item.at))
        line.append(head, text)
        lines.append(line)
        if (instant) text.textContent = item.text
        else {
          text.classList.add('typing')
          for (let i = 1; i <= item.text.length; i += 2) { text.textContent = item.text.slice(0, i); await wait(28) }
          text.textContent = item.text
          text.classList.remove('typing')
        }
        if (item.vi) line.append(el('div', 'line-vi', `→ ${item.vi}`))
        if (phoneLines) {
          const copy = line.cloneNode(true)
          copy.className = 'ph-line'
          phoneLines.append(copy)
          while (phoneLines.children.length > 5) phoneLines.firstElementChild.remove()
        }
        if (phoneTime) phoneTime.textContent = item.at
      } else if (item.point) {
        const point = el('div', 'point', item.text)
        point.prepend(el('small', '', item.point))
        points.append(point)
      } else {
        const task = el('div', 'point task'), check = el('span', 'check'), body = el('div')
        check.innerHTML = tick
        body.append(el('b', '', `${item.task} · `), document.createTextNode(item.text), el('em', '', item.due))
        task.append(check, body)
        points.append(task)
      }
    }
    if (calm) script.forEach(item => add(item, true))
    else (async () => {
      for (;;) {
        lines.replaceChildren(); points.replaceChildren(); phoneLines?.replaceChildren()
        if (phoneTime) phoneTime.textContent = '00:00'
        demo.classList.remove('fading')
        await wait(500)
        for (const item of script) { await add(item, false); await wait(item.who ? 650 : 900) }
        await wait(4200)
        demo.classList.add('fading')
        await wait(600)
      }
    })()
  }
})()
