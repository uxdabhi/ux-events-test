const { useEffect, useRef, useState } = React;

function WorldMap(props) {
  const containerRef = useRef(null);
  const [world, setWorld] = useState(null);
  const [selected, setSelected] = useState(null);
  const [size, setSize] = useState({ w: 900, h: 468 });

  useEffect(() => {
    let alive = true;
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json')
      .then(r => r.json())
      .then(topo => {
        if (!alive) return;
        setWorld(window.topojson.feature(topo, topo.objects.countries));
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    function onResize() {
      if (containerRef.current) {
        const w = containerRef.current.clientWidth;
        setSize({ w, h: Math.round(w * 0.52) });
      }
    }
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const events = props.events || [];
  const svgElRef = useRef(null);
  const zoomGRef = useRef(null);
  const [transform, setTransform] = useState(null);

  useEffect(() => {
    if (!window.d3 || !svgElRef.current) return;
    const d3 = window.d3;
    const svgSel = d3.select(svgElRef.current);
    const zoom = d3.zoom()
      .scaleExtent([1, 8])
      .on('zoom', (event) => setTransform(event.transform));
    svgSel.call(zoom);
    zoomGRef.current = zoom;
    return () => { svgSel.on('.zoom', null); };
  }, [world, size.w, size.h]);

  if (!world || !window.d3) {
    return React.createElement('div', {
      ref: containerRef,
      style: { width: '100%', height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#54585F', fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, border: '1px solid #DEDED6', background: '#FAFAF8' }
    }, 'Loading map…');
  }

  const d3 = window.d3;
  const projection = d3.geoNaturalEarth1().fitSize([size.w, size.h], world);
  const path = d3.geoPath(projection);
  const selPos = selected ? projection([selected.lng, selected.lat]) : null;

  return React.createElement('div', { ref: containerRef, style: { width: '100%', position: 'relative', border: '1px solid #DEDED6' } },
    React.createElement('svg', { ref: svgElRef, width: size.w, height: size.h, style: { display: 'block', background: '#FAFAF8', width: '100%', height: 'auto', touchAction: 'none', cursor: 'grab' }, viewBox: `0 0 ${size.w} ${size.h}` },
      React.createElement('g', { transform: transform ? transform.toString() : null },
        React.createElement('g', null, world.features.map((f, i) =>
          React.createElement('path', { key: i, d: path(f), fill: '#EAEAE3', stroke: '#DEDED6', strokeWidth: 0.6 })
        )),
        React.createElement('g', null, events.map((ev, i) => {
          const p = projection([ev.lng, ev.lat]);
          if (!p) return null;
          const active = selected && selected.title === ev.title;
          const k = transform ? transform.k : 1;
          return React.createElement('circle', {
            key: i, cx: p[0], cy: p[1], r: (active ? 7 : 5) / k,
            fill: '#0E7C86', stroke: '#FAFAF8', strokeWidth: 1.5 / k,
            style: { cursor: 'pointer' }, onClick: () => setSelected(ev)
          });
        }))
      )
    ),
    selected && selPos && (() => {
      const k = transform ? transform.k : 1;
      const tx = transform ? transform.x : 0;
      const ty = transform ? transform.y : 0;
      const screenX = selPos[0] * k + tx;
      const screenY = selPos[1] * k + ty;
      return React.createElement('div', {
      style: {
        position: 'absolute',
        left: Math.min(Math.max(screenX - 110, 8), size.w - 228),
        top: Math.max(screenY - 132, 8),
        width: 220, background: '#FAFAF8', border: '1px solid #DEDED6',
        boxShadow: '0 6px 18px rgba(21,23,27,0.14)', padding: 16,
        fontFamily: "'IBM Plex Sans', sans-serif"
      }
    },
      React.createElement('button', {
        onClick: () => setSelected(null),
        style: { position: 'absolute', top: 6, right: 8, background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, color: '#54585F', lineHeight: 1 }
      }, '\u00d7'),
      React.createElement('div', { style: { fontFamily: "'Newsreader', serif", fontWeight: 500, fontSize: 15.5, marginBottom: 6, paddingRight: 14 } }, selected.title),
      React.createElement('div', { style: { fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#0E7C86', marginBottom: 4 } }, selected.dateLabel),
      React.createElement('div', { style: { fontSize: 13, color: '#54585F', marginBottom: 10 } }, selected.venue),
      React.createElement('div', { style: { display: 'flex', gap: 14 } },
        React.createElement('a', {
          href: selected.link, target: '_blank', rel: 'noopener',
          style: { fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: '#0E7C86' }
        }, 'Explore \u2192'),
        React.createElement('a', {
          href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(selected.venue),
          target: '_blank', rel: 'noopener',
          style: { fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: '#54585F' }
        }, 'Google Maps \u2192')
      )
      );
    })()
  );
}

module.exports = { WorldMap };
