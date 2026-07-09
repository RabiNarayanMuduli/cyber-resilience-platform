import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

// Maps each attack button's endpoint_id to which graph edges to highlight
const SCENARIO_PHASES = {
  'CBSE-AUTH-SRV-01': ['initial_access'],
  'CBSE-INTERNAL-SRV-02': ['initial_access', 'lateral_movement'],
  'CBSE-DB-SRV-03': ['initial_access', 'lateral_movement', 'exfiltration'],
};

const PHASE_COLORS = {
  initial_access: '#f59e0b',    // amber
  lateral_movement: '#f97316',  // orange
  exfiltration: '#ef4444',      // red
};

const GROUP_COLORS = {
  external: '#6b7280',
  user_endpoint: '#3b82f6',
  infrastructure: '#eab308',
  critical_asset: '#10b981',
};

export const AttackGraph = ({ activeEndpoint }) => {
  const svgRef = useRef(null);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 700;
    const height = 320;

    svg
      .attr('viewBox', [0, 0, width, height])
      .style('width', '100%')
      .style('height', 'auto')
      .style('background', '#111827')
      .style('border-radius', '0.75rem');

    // Arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 32)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#4b5563');

    svg.append('defs').append('marker')
      .attr('id', 'arrow-active')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 32)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#ef4444');

    d3.json('/attack_graph.json').then((data) => {
      const edges = data.edges || data.links || [];
      const nodes = data.nodes;

      // Determine active phases for current scenario
      const activePhases = activeEndpoint
        ? SCENARIO_PHASES[activeEndpoint] || []
        : [];

      const simulation = d3.forceSimulation(nodes)
        .force('link', d3.forceLink(edges).id(d => d.id).distance(160))
        .force('charge', d3.forceManyBody().strength(-600))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('y', d3.forceY(height / 2).strength(0.5));

      // Draw edges
      const link = svg.append('g')
        .selectAll('line')
        .data(edges)
        .join('line')
        .attr('stroke', d =>
          activePhases.includes(d.phase)
            ? PHASE_COLORS[d.phase]
            : '#374151'
        )
        .attr('stroke-width', d => activePhases.includes(d.phase) ? 3 : 1.5)
        .attr('stroke-opacity', d => activePhases.includes(d.phase) ? 1 : 0.4)
        .attr('marker-end', d =>
          activePhases.includes(d.phase) ? 'url(#arrow-active)' : 'url(#arrow)'
        );

      // Animate active edges with a pulsing effect
      if (activePhases.length > 0) {
        link.filter(d => activePhases.includes(d.phase))
          .each(function () {
            d3.select(this)
              .transition()
              .duration(800)
              .attr('stroke-opacity', 0.3)
              .transition()
              .duration(800)
              .attr('stroke-opacity', 1)
              .on('end', function repeat() {
                d3.select(this)
                  .transition().duration(800).attr('stroke-opacity', 0.3)
                  .transition().duration(800).attr('stroke-opacity', 1)
                  .on('end', repeat);
              });
          });
      }

      // Edge labels
      const edgeLabels = svg.append('g')
        .selectAll('text')
        .data(edges)
        .join('text')
        .text(d => d.action)
        .attr('font-size', '10px')
        .attr('fill', d =>
          activePhases.includes(d.phase) ? '#f9fafb' : '#6b7280'
        )
        .attr('text-anchor', 'middle')
        .style('pointer-events', 'none');

      // Nodes
      const node = svg.append('g')
        .selectAll('circle')
        .data(nodes)
        .join('circle')
        .attr('r', d => {
          const isActive = activeEndpoint && d.id === activeEndpoint;
          return isActive ? 26 : 20;
        })
        .attr('fill', d => GROUP_COLORS[d.group] || '#6b7280')
        .attr('stroke', d => {
          const isActive = activeEndpoint && d.id === activeEndpoint;
          return isActive ? '#ffffff' : '#1f2937';
        })
        .attr('stroke-width', d => {
          const isActive = activeEndpoint && d.id === activeEndpoint;
          return isActive ? 3 : 1.5;
        })
        .on('mouseover', function (event, d) {
          d3.select(this).transition().duration(150).attr('r', 28).attr('stroke', '#fff');
          svg.append('text')
            .attr('id', 'tooltip')
            .attr('x', 12).attr('y', 20)
            .attr('fill', '#f9fafb')
            .attr('font-size', '11px')
            .attr('font-weight', 'bold')
            .text(d.description);
        })
        .on('mouseout', function (event, d) {
          const isActive = activeEndpoint && d.id === activeEndpoint;
          d3.select(this).transition().duration(150)
            .attr('r', isActive ? 26 : 20)
            .attr('stroke', isActive ? '#ffffff' : '#1f2937');
          d3.select('#tooltip').remove();
        })
        .call(
          d3.drag()
            .on('start', (event, d) => {
              if (!event.active) simulation.alphaTarget(0.3).restart();
              d.fx = d.x; d.fy = d.y;
            })
            .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
            .on('end', (event, d) => {
              if (!event.active) simulation.alphaTarget(0);
              d.fx = null; d.fy = null;
            })
        );

      // Node labels
      const nodeLabels = svg.append('g')
        .selectAll('text')
        .data(nodes)
        .join('text')
        .text(d => d.id)
        .attr('font-size', '11px')
        .attr('font-weight', 'bold')
        .attr('fill', d => {
          const isActive = activeEndpoint && d.id === activeEndpoint;
          return isActive ? '#ffffff' : '#9ca3af';
        })
        .attr('text-anchor', 'middle')
        .attr('dy', -32)
        .style('pointer-events', 'none');

      simulation.on('tick', () => {
        link
          .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
          .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
        edgeLabels
          .attr('x', d => (d.source.x + d.target.x) / 2)
          .attr('y', d => (d.source.y + d.target.y) / 2 - 8);
        node.attr('cx', d => d.x).attr('cy', d => d.y);
        nodeLabels.attr('x', d => d.x).attr('y', d => d.y);
      });

    }).catch(() => {
      svg.append('text')
        .attr('x', width / 2).attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#6b7280')
        .attr('font-size', '14px')
        .text('Run scripts/generate_attack_graph.py to load graph');
    });
  }, [activeEndpoint]); // re-renders when active attack changes

  // Legend
  const legend = [
    { color: '#6b7280', label: 'External Attacker' },
    { color: '#3b82f6', label: 'Auth Server' },
    { color: '#eab308', label: 'Internal Server' },
    { color: '#10b981', label: 'Database' },
  ];

  return (
    <div className="w-full bg-gray-900 border border-gray-700 shadow-lg rounded-xl overflow-hidden">
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold text-lg">Live Attack Path</h2>
          <p className="text-gray-400 text-xs">
            {activeEndpoint
              ? `🔴 Active attack on ${activeEndpoint} — path highlighted`
              : 'Simulate an attack above to see the kill chain animate'}
          </p>
        </div>
        <div className="flex gap-3">
          {legend.map(l => (
            <div key={l.label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }}></div>
              <span className="text-gray-400 text-xs">{l.label}</span>
            </div>
          ))}
        </div>
      </div>
      <svg ref={svgRef} className="w-full cursor-grab active:cursor-grabbing" />
    </div>
  );
};