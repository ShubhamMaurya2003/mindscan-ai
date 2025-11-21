import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { MemoryNode, MemoryLink } from '../types';

// Mock Data
const MOCK_NODES: MemoryNode[] = [
  { id: "User", label: "User", group: 1, value: 20 },
  { id: "Physics", label: "Physics", group: 2, value: 15 },
  { id: "Exam", label: "Final Exam", group: 2, value: 10 },
  { id: "Music", label: "Guitar", group: 3, value: 8 },
  { id: "Routine", label: "Morning Walk", group: 4, value: 5 },
  { id: "Friend", label: "Rahul", group: 1, value: 5 },
];

const MOCK_LINKS: MemoryLink[] = [
  { source: "User", target: "Physics", value: 5 },
  { source: "Physics", target: "Exam", value: 8 },
  { source: "User", target: "Music", value: 3 },
  { source: "User", target: "Routine", value: 2 },
  { source: "User", target: "Friend", value: 4 },
];

const MemoryGraph: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = svgRef.current.clientWidth;
    const height = 400;
    
    // Clear previous
    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", [0, 0, width, height])
      .attr("style", "max-width: 100%; height: auto;");

    const simulation = d3.forceSimulation(MOCK_NODES as any)
      .force("link", d3.forceLink(MOCK_LINKS).id((d: any) => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2));

    const link = svg.append("g")
      .attr("stroke", "#4b5563")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(MOCK_LINKS)
      .join("line")
      .attr("stroke-width", (d) => Math.sqrt(d.value));

    const node = svg.append("g")
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5)
      .selectAll("circle")
      .data(MOCK_NODES)
      .join("circle")
      .attr("r", (d) => d.value)
      .attr("fill", (d) => {
          if (d.group === 1) return "#06b6d4"; // Cyan
          if (d.group === 2) return "#a855f7"; // Purple
          if (d.group === 3) return "#10b981"; // Emerald
          return "#6b7280";
      });

    node.append("title")
      .text((d) => d.label);
    
    const labels = svg.append("g")
        .selectAll("text")
        .data(MOCK_NODES)
        .join("text")
        .text(d => d.label)
        .attr('font-size', 12)
        .attr('fill', '#e5e7eb')
        .attr('dx', 15)
        .attr('dy', 4);

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);

      labels
        .attr("x", (d: any) => d.x)
        .attr("y", (d: any) => d.y);
    });

  }, []);

  return (
    <div className="w-full bg-gray-900 rounded-xl border border-gray-800 p-4">
        <h3 className="text-cyan-400 font-bold mb-4">Memory Graph (MindScan Cortex)</h3>
        <svg ref={svgRef} className="w-full h-[400px] bg-gray-900/50 rounded-lg"></svg>
    </div>
  );
};

export default MemoryGraph;
