const express = require("express");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function isValidEdgeText(value) {
  return /^[A-Z]\s*->\s*[A-Z]$/.test(value);
}

function makeNodeValue(name, map) {
  if (!map[name]) {
    map[name] = {
      name,
      children: []
    };
  }

  return map[name];
}

function buildTreeShape(rootName, childMap, nodeMap) {
  const rootNode = makeNodeValue(rootName, nodeMap);
  const children = childMap[rootName] || [];

  for (const childName of children) {
    rootNode.children.push(buildTreeShape(childName, childMap, nodeMap));
  }

  return rootNode;
}

function countDepth(node) {
  if (!node || !node.children || node.children.length === 0) {
    return 1;
  }

  let deepest = 0;

  for (const child of node.children) {
    const childDepth = countDepth(child);
    if (childDepth > deepest) {
      deepest = childDepth;
    }
  }

  return deepest + 1;
}

function processEdges(inputList) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const cleanEdges = [];
  const seenEdges = new Set();
  const savedDuplicates = new Set();

  if (!Array.isArray(inputList)) {
    return {
      hierarchies: [],
      invalid_entries: ["data must be an array"],
      duplicate_edges: [],
      summary: {
        total_trees: 0,
        total_cycles: 0,
        largest_tree_root: ""
      }
    };
  }

  for (const item of inputList) {
    if (typeof item !== "string") {
      invalidEntries.push(String(item));
      continue;
    }

    const trimmed = item.trim();

    if (!isValidEdgeText(trimmed)) {
      invalidEntries.push(trimmed);
      continue;
    }

    const parts = trimmed.split("->");
    const from = parts[0].trim();
    const to = parts[1].trim();

    if (!from || !to) {
      invalidEntries.push(trimmed);
      continue;
    }

    if (from === to) {
      invalidEntries.push(trimmed);
      continue;
    }

    const edgeKey = `${from}->${to}`;

    if (seenEdges.has(edgeKey)) {
      if (!savedDuplicates.has(edgeKey)) {
        duplicateEdges.push(edgeKey);
        savedDuplicates.add(edgeKey);
      }
      continue;
    }

    seenEdges.add(edgeKey);
    cleanEdges.push({ from, to, text: edgeKey });
  }

  const allNodes = new Set();
  const parentOf = {};
  const childMap = {};
  const usedEdges = [];

  for (const edge of cleanEdges) {
    allNodes.add(edge.from);
    allNodes.add(edge.to);

    if (parentOf[edge.to]) {
      continue;
    }

    parentOf[edge.to] = edge.from;

    if (!childMap[edge.from]) {
      childMap[edge.from] = [];
    }

    childMap[edge.from].push(edge.to);
    usedEdges.push(edge);
  }

  const nodeList = Array.from(allNodes).sort();
  const rootNodes = [];

  for (const node of nodeList) {
    if (!parentOf[node]) {
      rootNodes.push(node);
    }
  }

  const cycleCheckVisited = new Set();
  const cycleCheckStack = new Set();

  function hasCycleNow(nodeName) {
    if (cycleCheckStack.has(nodeName)) {
      return true;
    }

    if (cycleCheckVisited.has(nodeName)) {
      return false;
    }

    cycleCheckVisited.add(nodeName);
    cycleCheckStack.add(nodeName);

    const nextNodes = childMap[nodeName] || [];
    for (const nextNode of nextNodes) {
      if (hasCycleNow(nextNode)) {
        return true;
      }
    }

    cycleCheckStack.delete(nodeName);
    return false;
  }

  let cycleFound = false;

  for (const node of nodeList) {
    if (!cycleCheckVisited.has(node) && hasCycleNow(node)) {
      cycleFound = true;
      break;
    }
  }

  if (cycleFound) {
    return {
      hierarchies: [{}],
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary: {
        total_trees: 0,
        total_cycles: 1,
        largest_tree_root: ""
      },
      has_cycle: true
    };
  }

  const rootsToUse = rootNodes.length > 0 ? rootNodes : nodeList.length > 0 ? [nodeList[0]] : [];
  const hierarchies = [];
  let deepestValue = 0;
  let largestTreeRoot = "";

  for (const root of rootsToUse) {
    const tree = buildTreeShape(root, childMap, {});
    const depth = countDepth(tree);

    hierarchies.push({
      root,
      depth,
      tree
    });

    if (depth > deepestValue) {
      deepestValue = depth;
      largestTreeRoot = root;
    }
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: hierarchies.length,
      total_cycles: 0,
      largest_tree_root: largestTreeRoot
    },
    has_cycle: false,
    used_edges: usedEdges.map((item) => item.text)
  };
}

app.get("/", (req, res) => {
  res.json({
    message: "BFHL backend is running"
  });
});

app.post("/bfhl", (req, res) => {
  const body = req.body || {};
  const result = processEdges(body.data);

  res.json({
    user_id: "divak_24042026",
    email_id: "your_email@example.com",
    college_roll_number: "your_roll",
    hierarchies: result.hierarchies,
    invalid_entries: result.invalid_entries,
    duplicate_edges: result.duplicate_edges,
    summary: result.summary,
    has_cycle: result.has_cycle
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
