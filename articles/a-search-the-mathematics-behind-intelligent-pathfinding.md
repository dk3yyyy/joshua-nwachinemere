---
title: "A* Search: The Mathematics Behind Intelligent Pathfinding"
slug: "a-search-the-mathematics-behind-intelligent-pathfinding"
date: "2026-12-21"
updated: "2026-12-24"
description: "A robot called Shakey had to cross a room. How A* turns a receipt and an honest guess into shortest paths, when its guarantee holds, and where it breaks."
tags: ["A* search", "pathfinding", "heuristic search", "algorithms", "Dijkstra", "Python"]
---

Imagine standing in a room full of furniture, with a map of the floor and a single question: what is the cheapest way out?

A robot called Shakey faced that question in the late 1960s. It stood in a room at the Stanford Research Institute and had to find its way past obstacles. Three researchers, Peter Hart, Nils Nilsson and Bertram Raphael, published a method in 1968 for planning that route. They called it A* (pronounced “A-star”). It still sits at the heart of pathfinding in games, robots and route planners.

It is easy to describe A* as “an algorithm that finds the shortest path”. That undersells it, and it is not quite true. The interesting part is how A* decides where to look. At every step it weighs two things: the cost it has already paid to reach a place, and an estimate of the cost still to go. It never knows the future; it only guesses it, carefully.

That raises the question this article answers: **how can an algorithm use an estimate of the future to make better decisions, without losing the guarantee of finding the best answer?**

**The short version:** A* is guaranteed to find a cheapest path only under specific conditions on its estimate and on how it is implemented. When those conditions hold, it usually explores far less than an algorithm with no estimate at all. How much less depends on how well the estimate, and the map it searches, reflect the real problem.

We will build A* from first principles. We start with the graph it searches, then where it came from and the maths behind its guarantee. Next comes a worked example you can check by hand, and the Python code. Finally, we test it on 46 random maps and a real London street network, and look at where it is used and where it falls short.

Every number in this article comes either from a cited primary source or from experiments run in Python 3.12. The worked-example code is included below. The larger benchmark scripts and raw results are not published with this version.

## The room, the robot and the graph

A search problem has six pieces: a set of **states**, a **start state**, the **actions** available in each state, a rule for where each action leads, a **goal test**, and a **cost** for each action. A solution is a sequence of actions from the start to a goal. An optimal solution is one with the lowest total cost.

That structure is a **graph**, G = (V, E). The states are vertices (nodes), the actions are edges, and each edge carries a non-negative cost. Two nodes joined by an edge are **neighbours**. Edges can be one-way (**directed**, like a one-way street) or two-way. A **path** follows edges from node to node; a **cycle** is a path that returns to where it started.

The cost of a path is the sum of its edge costs:

$$
c(P) = \sum_{i=0}^{k-1} c(v_i, v_{i+1})
$$

Its **length** is the number of edges it uses, k. Cost and length agree only when every edge costs 1, and confusing them is a classic mistake. In Figure 1, the route A → B → E uses just 2 edges but costs 8. The route A → B → C → D → E uses 4 edges and costs only 6.

![Directed graph with nodes A, B, C, D and E. A→B costs 2, A→C costs 5, B→C costs 1, C→D costs 2, D→B costs 3, D→E costs 1 and B→E costs 6. The green cheapest route A→B→C→D→E costs 6; the dashed red two-edge route A→B→E costs 8.](a-search-the-mathematics-behind-intelligent-pathfinding/01-weighted-directed-graph.png "Figure 1: A small weighted, directed graph. The cheapest route from A to E is not the one with the fewest edges.")

### Why not just try every route?

Because the number of routes explodes. Suppose each state has b possible actions and the solution is d steps deep. A blind search may need to look at 1 + b + b² + … + b^d nodes. With b = 10 and d = 10, that is about 1.1 × 10¹⁰ nodes.

Search algorithms come in two families:

- **Uninformed** search (breadth-first search, depth-first search, Dijkstra’s algorithm) uses only the problem definition. It has no idea which direction the goal lies in.
- **Informed** search (Greedy Best-First Search, A*) also uses a **heuristic**: a function h(n) that estimates the remaining cost from node n to the goal.

Informed search is not automatically better. A heuristic costs time to compute, and a poor one can mislead the search. We will measure exactly that later.

### The map is not the territory

One idea runs through the whole article. A* searches a model of the world, not the world itself. If the map leaves out a closed bridge, or the grid is too coarse to show a doorway, A* will return a path that is perfect for the model and wrong for the world. The quality of the graph matters as much as the quality of the algorithm.

## The robot, the star and a correction

A* was born in the Shakey project. The project ran at the Stanford Research Institute (now SRI International) from 1966 to 1972. Shakey needed to plan routes through a graph of navigation waypoints. Hart, Nilsson and Raphael set out to do that efficiently and provably well.

In 2019, all three answered a student’s email about how the algorithm came about. Their replies were published in *Communications of the ACM* in January 2020. Raphael remembered it this way:

1. Nilsson showed him a route-planning procedure for Shakey, which he called “Algorithm A”.
2. Raphael suggested a modification he thought would be more efficient. Nilsson’s own history of AI credits him with the key idea: score each node by the distance travelled so far **plus** the estimated distance still to go.
3. Hart suggested that the modified version might be not just better but optimal, under certain conditions.
4. The three spent a week or two working out exactly what those conditions were.

Their paper, *A Formal Basis for the Heuristic Determination of Minimum Cost Paths*, appeared in *IEEE Transactions on Systems Science and Cybernetics* in July 1968. It opened by noting that there had been “no underlying theory to guide the development of efficient search procedures” for minimum-cost paths. A* supplied one.

### What the star means

The authors remember the name slightly differently. Raphael calls it a quick and rather arbitrary label to tell the new algorithm apart from plain “Algorithm A”. Hart says he borrowed the star from statistics, where it marks a special or optimal value, and that it has nothing to do with the “Kleene star” from regular expressions. Nilsson agreed with Hart. In his history of AI, he wrote that the “A” stood for algorithm and the star for its special property of finding shortest paths.

### A correction, and a correction to the correction

In December 1972 the authors published a two-page correction in the *SIGART Newsletter*. A professor, Ron Colman of California State University, Fullerton, had noticed something about their proof of optimality. The proof claimed that A* expands no more nodes than any other admissible algorithm using the same information. Yet it never used the consistency assumption, which we meet below. The authors concluded that their optimality result was true more generally than they had claimed. Consistency was still needed for two lemmas and for the shortcut of never reopening a closed node.

In 1985, Rina Dechter and Judea Pearl showed that this wider claim does not hold. Without that assumption, other algorithms with the same information can beat A*. The episode is a good warning for the rest of this article. A*’s guarantees are real, but they are conditional, and even its inventors briefly stretched them too far.

## The big idea: receipt plus guess

A* keeps a frontier of places it has discovered but not yet explored. It always explores next the one with the smallest value of:

`f(n) = g(n) + h(n)`

- **g(n)** is the *known* cost of the best path found so far from the start to node n. It is history: money already spent, or a receipt.
- **h(n)** is the *estimated* cost from n to the goal. It is a forecast.
- **f(n)** is therefore the estimated total cost of the cheapest complete route that passes through n.

Exploring a node, or “expanding” it, means looking at each of its neighbours and recording any cheaper route to them. A* repeats this until the goal itself comes out of the frontier.

### Two simpler relatives

A* is easiest to understand next to the two algorithms it sits between. Each ranks the frontier by a different number (Figure 2).

| Algorithm | Explores next the node with the smallest… | Uses a heuristic? | Guaranteed cheapest path? |
| --- | --- | --- | --- |
| Dijkstra’s algorithm (uniform-cost search) | g(n), cost so far | No | Yes, if no edge cost is negative |
| Greedy Best-First Search | h(n), estimated cost to go | Yes | No |
| A* | g(n) + h(n) | Yes | Yes, under the conditions in the next section |

![Three side-by-side search diagrams from start S through node n to goal G. Dijkstra highlights g(n), the cost paid from S to n; Greedy Best-First highlights h(n), the estimated cost from n to G; A* highlights both g(n) and h(n).](a-search-the-mathematics-behind-intelligent-pathfinding/02-three-search-strategies.png "Figure 2: What each algorithm looks at when choosing which node to explore next. Dijkstra looks only backwards, Greedy only forwards, A* both ways.")

**Dijkstra** expands outwards in rings of equal cost. It is guaranteed to find the cheapest path, but it spends just as much effort on directions that lead away from the goal as on those that lead towards it.

**Greedy Best-First Search** rushes towards whatever looks closest to the goal. It is often fast, but it ignores how much a route has already cost, so it can commit to an expensive detour.

A* adds the two together. A node that is close to the goal but expensive to reach does not look attractive. Neither does a cheap node that is far away. A node that is good on *both* counts does.

It is tempting to call A* “Dijkstra plus Greedy”, but that is not quite right. It is a single ranking rule, and whether it finds the cheapest path depends on the heuristic and on two implementation details covered later. When the heuristic is zero everywhere, A* becomes exactly Dijkstra’s algorithm.

## What makes an estimate honest?

Everything A* guarantees depends on its heuristic h(n). Two properties matter: whether the estimate can ever be too high, and whether it behaves sensibly from one step to the next.

### Heuristics for grids

On a grid, the natural estimates are distances. Write dx and dy for how far the current cell is from the goal horizontally and vertically:

$$
\begin{aligned}
h_{\text{Manhattan}} &= dx + dy \\
h_{\text{Euclidean}} &= \sqrt{dx^2 + dy^2} \\
h_{\text{Chebyshev}} &= \max(dx, dy) \\
h_{\text{octile}} &= \max(dx, dy) + (\sqrt{2} - 1)\,\min(dx, dy)
\end{aligned}
$$

Each one is the true distance on an empty grid for a particular way of moving (Figure 3). Manhattan distance counts moves when you can only go up, down, left or right. Octile distance assumes diagonal moves are allowed and cost √2, so a route makes min(dx, dy) diagonal moves and the rest straight ones. Chebyshev distance is the count of “king moves” when a diagonal costs the same as a straight step.

![Four 5 by 3 grids from the same bottom-left start cell n to the top-right goal cell G, with dx = 4 and dy = 2. Manhattan takes four right steps and two up steps for 6; Euclidean is a straight diagonal of about 4.47; Chebyshev takes two diagonals and two straight steps for 4; Octile takes two diagonal moves at √2 plus two straight steps for about 4.83.](a-search-the-mathematics-behind-intelligent-pathfinding/03-four-grid-heuristics.png "Figure 3: The four grid heuristics measured from the same cell to the same goal (dx = 4, dy = 2), each with a route that achieves it under its own movement rule.")

The catch is that a heuristic is only safe for the movement rule it matches:

| Movement | Manhattan | Euclidean | Chebyshev | Octile (diagonal = √2) |
| --- | --- | --- | --- | --- |
| 4 directions, cost 1 | exact | safe, weaker | safe, weaker | safe, weaker |
| 8 directions, diagonal costs √2 | unsafe: says 2 where the truth is 1.414 | safe | safe | exact |
| 8 directions, diagonal costs 1 | unsafe | unsafe: says 1.414 where the truth is 1 | exact | unsafe |

“Exact” means equal to the true distance on an empty grid. “Weaker” means it underestimates more, so A* explores more. “Unsafe” means it can overestimate, which breaks the guarantee. With diagonal moves costing 1, setting the diagonal cost in the octile formula to 1 turns it into Chebyshev distance, which is exact again.

### Admissible: never too optimistic about the cost

A heuristic is **admissible** if it never overestimates the true cheapest remaining cost, written h*(n):

$$0 \le h(n) \le h^*(n) \quad \text{for every node } n$$

This is what lets A* skip parts of the map safely. An admissible estimate is optimistic. Whatever it says a route through n will cost, the truth is at least that much. So if the cheapest route found so far already costs less than a node’s estimate, nothing through that node can beat it.

### Consistent: no sudden drops

A heuristic is **consistent** (or monotone) if, for every edge from n to a neighbour n′ with cost c(n, n′):

$$h(n) \le c(n, n') + h(n'), \qquad h(\text{goal}) = 0$$

This is a triangle inequality (Figure 4). The estimate from n should never be more than one step plus the estimate from the next node.

![Left: a triangle-inequality diagram showing h(n) ≤ c(n, n′) + h(n′). Right: a path S → A → G with h(S) = 4, h(A) = 1 and h(G) = 0, edge costs 1 and 3, and f falling from 4 at S to 2 at A: the heuristic is admissible but not consistent.](a-search-the-mathematics-behind-intelligent-pathfinding/04-consistency-triangle.png "Figure 4: Left: consistency is a triangle inequality between a real edge and two estimates. Right: a heuristic that is admissible but not consistent, so f falls from 4 to 2 along the path.")

Consistency implies admissibility. The proof works backwards from the goal along a cheapest path. At the goal, h = 0 = h*. At each step back, h(n) ≤ c(n, n′) + h(n′) ≤ c(n, n′) + h*(n′) = h*(n). If no route to the goal exists, h*(n) is infinite and there is nothing to prove.

The reverse is false. In Figure 4, S → A costs 1 and A → G costs 3, with h(S) = 4 and h(A) = 1. Both values are admissible, since the true costs are 4 and 3. But 4 > 1 + 1, so the heuristic is not consistent.

Consistency buys something important. With a consistent heuristic, f never decreases along a path:

$$f(n') = g(n) + c(n, n') + h(n') \;\ge\; g(n) + h(n) = f(n)$$

So by the time A* takes a node off the frontier, it has already found the cheapest way to reach it. It will never need to look at that node again. This is the practical payoff that the 1972 correction singled out.

In practice most hand-made heuristics are consistent. Dechter and Pearl explain why. The usual way to design one is to solve a simplified version of the problem, such as ignoring obstacles, and any heuristic built that way is automatically consistent.

A better heuristic means less searching, with one condition. Suppose h₂ ≥ h₁ at every node and both are consistent. Then A* with h₂ expands no node that A* with h₁ would skip, apart from ties on the last f value. Robert Holte showed in 2010 that the popular belief “more accurate always means fewer expansions” is false for heuristics that are admissible but not consistent.

## A* on a trap map, step by step

A* needs four pieces of bookkeeping:

- a **frontier**: a priority queue of discovered nodes, ordered by f;
- a **g table**: the cheapest known cost to reach each node;
- a **parent table**: where each node was reached from, so the path can be rebuilt at the end;
- a **tie-breaking rule** for nodes with equal f.

The loop then runs like this (Figure 5):

1. Put the start on the frontier with g = 0.
2. Take the node with the smallest f off the frontier.
3. If it is the goal, follow the parent links back to the start and stop.
4. Otherwise, for each neighbour, work out the cost of reaching it through this node.
5. If that is cheaper than any route found before, record the new cost and parent. Put the neighbour on the frontier with f = g + h.
6. Go back to step 2. If the frontier runs empty, there is no path.

![Flowchart of the A* loop. Put the start on the frontier with g = 0; while the frontier is not empty, take the node with the smallest f. If it is the goal, follow parent links back to the start and stop. Otherwise, for each neighbour, compute its new g; if that is cheaper than any route found before, record the new g and parent and put the neighbour on the frontier with f = g + h, otherwise skip it. A “More neighbours?” test loops back to step 4 for the next neighbour; when none remain, the search repeats from the frontier check. If the frontier empties, no path exists.](a-search-the-mathematics-behind-intelligent-pathfinding/05-astar-loop-flowchart.png "Figure 5: The A* loop. The goal test happens when a node is taken off the frontier, not when it is first discovered.")

### A worked example you can check by hand

Figure 6 shows a 5 × 5 grid built as a trap. The start S is at row 2, column 0; the goal G is at row 2, column 4. Black cells are walls. Moves go up, right, down or left, each costing 1. The heuristic is Manhattan distance. Ties on f go to the node with the lower h, then to whichever was added first.

The straight line to the goal runs into a dead-end pocket below the wall. Manhattan distance cannot see walls, so it points A* straight into the pocket:

| Step | Node expanded (row, col) | g | h | f | What happens |
| --- | --- | --- | --- | --- | --- |
| 1 | (2,0) start | 0 | 4 | 4 | Adds (1,0) and (2,1) |
| 2 | (2,1) | 1 | 3 | 4 | Adds (2,2), heading for the goal |
| 3 | (2,2) | 2 | 2 | 4 | Adds (3,2): the wall blocks the way right |
| 4 | (3,2) | 3 | 3 | 6 | Adds (4,2), deeper into the pocket |
| 5 | (1,0) | 1 | 5 | 6 | Adds (0,0): the northern detour begins |
| 6 | (4,2) | 4 | 4 | 8 | Adds (4,1); the pocket is a dead end |
| 7 | (0,0) | 2 | 6 | 8 | Adds (0,1) |
| 8 | (0,1) | 3 | 5 | 8 | Adds (0,2) |
| 9 | (0,2) | 4 | 4 | 8 | Adds (0,3) |
| 10 | (0,3) | 5 | 3 | 8 | Adds (0,4) |
| 11 | (0,4) | 6 | 2 | 8 | Adds (1,4) |
| 12 | (1,4) | 7 | 1 | 8 | Adds the goal (2,4) |
| 13 | (2,4) goal | 8 | 0 | 8 | Goal taken off the frontier: stop |

![Five panels of the same 5 by 5 trap map showing A* after steps 1, 4, 6 and 10, and the final path. Walls form a dead-end pocket below the start. A* first follows the corridor into the pocket, then switches to the northern detour along the top row, finishing with the nine-cell path shown in red; expanded cells are light blue, frontier cells yellow, obstacles black, and start and goal green.](a-search-the-mathematics-behind-intelligent-pathfinding/06-trap-map-steps.png "Figure 6: The same search drawn after steps 1, 4, 6 and 10, and at the end. Light blue cells have been expanded, yellow cells are waiting on the frontier, and the red cells are the final path.")

A* returns the path along the top row, with cost 8, after 13 expansions. Three things are worth checking in the table:

- **f never decreases**: 4, 4, 4, 6, 6, 8, 8, … That is consistency at work.
- **Every node with f < 8 was expanded** (5 of them), as theory requires. The other 8 expansions all sit on the f = 8 contour.
- **The pocket cell (4,2) was expanded only because of a tie.** It has f = 8, like the nodes on the true route. With a different tie rule, newest first and ignoring h, A* skips it and finishes in 12 expansions.

Why didn’t A* do better? The map has only 17 open cells, and Dijkstra’s algorithm explores 15 of them before reaching the goal. A perfect heuristic would expand just the 9 cells of the final path. Manhattan distance manages 13 because, from the start, it sees only half the real cost: it estimates 4, while the true cost is 8.

### The code

Here is a complete A* in Python, using the standard library’s `heapq` as the priority queue. It reproduces the table above exactly: cost 8 after 13 expansions.

```python
import heapq, math

TOL = 1e-9

def astar(neighbours, start, goal, h):
    """Return (path, cost, expanded). neighbours(n) yields (next_node, step_cost)."""
    g = {start: 0.0}  # best known cost from the start
    parent = {start: None}  # how we reached each node
    counter = 0  # breaks ties: first in, first out
    # (f, h, counter, node)
    frontier = [(h(start), h(start), counter, start)]
    expanded = 0
    while frontier:
        f, _, _, node = heapq.heappop(frontier)
        if f > g[node] + h(node) + TOL:
            continue  # stale: a cheaper route was found later
        expanded += 1
        if node == goal:  # goal test when the node is expanded
            path = []
            while node is not None:
                path.append(node)
                node = parent[node]
            return path[::-1], g[goal], expanded
        for nxt, cost in neighbours(node):
            new_g = g[node] + cost
            # record only a cheaper route to nxt
            if new_g < g.get(nxt, math.inf) - TOL:
                g[nxt], parent[nxt] = new_g, node
                counter += 1
                heapq.heappush(
                    frontier,
                    (new_g + h(nxt), h(nxt), counter, nxt),
                )
    return None, math.inf, expanded

# 5x5 trap map: S start, G goal, # wall
ROWS = [".....", ".###.", "S..#G", "##.#.", "...#."]

def find(ch):
    return next(
        (r, c)
        for r, row in enumerate(ROWS)
        for c, x in enumerate(row)
        if x == ch
    )

START, GOAL = find("S"), find("G")

def grid_neighbours(cell):
    # up, right, down, left; every move costs 1
    r, c = cell
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
        nr, nc = r + dr, c + dc
        if (0 <= nr < len(ROWS)
                and 0 <= nc < len(ROWS[0])
                and ROWS[nr][nc] != "#"):
            yield (nr, nc), 1

def manhattan(cell):
    return abs(cell[0] - GOAL[0]) + abs(
        cell[1] - GOAL[1]
    )

path, cost, expanded = astar(
    grid_neighbours, START, GOAL, manhattan
)
print("cost:", cost, "expanded:", expanded)
print("path:", path)
```

Two details in this code matter more than they look:

- **Duplicate entries instead of updates.** Python’s heapq cannot change a priority in place. When a cheaper route to a node turns up, the code pushes the node again. Later it skips the out-of-date entry. That check compares costs rather than a “visited” flag, so a node whose cost improves after it was expanded gets expanded again automatically. We will see why that matters shortly.
- **The tiny tolerance, 1e-9.** Floating-point addition is not associative: (1 + √2) + √2 and (√2 + √2) + 1 differ in the last bit. Without the tolerance, in these experiments A* “re-expanded” nodes on every 8-direction test map over cost differences of about 7 × 10⁻¹⁵. That is harmless, but it inflates the work and the counts.

## When the guarantee holds, and when it quietly breaks

A* is guaranteed to return a cheapest path when all of these hold:

- the heuristic is **admissible**;
- every step costs at least some fixed amount greater than zero, and each node has finitely many neighbours;
- the goal test happens when a node is **taken off** the frontier, not when it is first discovered;
- either the heuristic is also **consistent**, or the implementation **re-expands** a node whenever it finds a cheaper route to it.

The argument for optimality is short. While the search runs, some node n on a cheapest route is always on the frontier, with f(n) ≤ C*, the optimal cost. That holds because an admissible h never overestimates. A worse goal G₂ has f(G₂) = g(G₂) > C*. So G₂ can never be taken off the frontier ahead of n. The first goal taken off is therefore a cheapest one.

The last two conditions are where real implementations go wrong. Two small graphs show why.

### Why the goal test must wait

In Figure 7 the heuristic is consistent. A* explores A, B, E, C, D, G in that order. When it expands E, it discovers the goal G at cost 9. If it stopped there, it would return a path costing 9. Because it waits until G is *taken off* the frontier, it first finds the route through C and D, which costs 7.

The same figure shows Greedy Best-First Search failing. Greedy follows the smallest h: from A to B (h = 2), then E (h = 1), then G, for a total cost of 9. It never notices that the route through C, which looked worse at first, is cheaper.

![Directed graph with start A, nodes B, C, D and E, and goal G. Edge costs are A→B 1, B→C 2, C→D 1, D→G 3, A→C 4, B→E 1 and E→G 7. Node heuristic values are A 3, B 2, C 4, D 3, E 1 and G 0. The green A* route A→B→C→D→G costs 7; the dashed red Greedy route A→B→E→G costs 9.](a-search-the-mathematics-behind-intelligent-pathfinding/07-goal-test-tradeoff.png "Figure 7: A* finds the cost-7 route (green); Greedy Best-First Search takes the cost-9 route (red) because it ignores the cost already paid. Numbers on edges are costs; h values are inside the nodes.")

### Why a node may need a second look

In Figure 8 the heuristic is admissible but **not** consistent. h(A) = 4 is more than the edge A → C (cost 1) plus h(C) = 0. Here is what happens:

1. A* expands S, then B (f = 3), then C, which it has reached via B at a cost of 3. From C it discovers G at a cost of 6.
2. It then expands A (f = 5) and finds a cheaper route to C, at a cost of 2.
3. With re-expansion, C is explored again. G improves to a cost of 5, and A* returns the true optimum, 5.

An implementation that refuses to revisit an expanded node returns 6. Both versions were run to confirm it.

![Graph with start S (h = 0), A (h = 4), B (h = 1), C (h = 0) and goal G (h = 0). Edges cost S→A 1, A→C 1, S→B 2, B→C 1 and C→G 3. The orange dashed path S→B→C→G costs 6; the green optimal path S→A→C→G costs 5. C is reached first via B at g = 3, then via A at g = 2, so C must be re-expanded.](a-search-the-mathematics-behind-intelligent-pathfinding/08-inconsistent-heuristic-reopening.png "Figure 8: An admissible but inconsistent heuristic. A* reaches C first by the cost-3 route; only re-expanding C finds the optimal cost-5 path.")

How bad can this get? In 1977, Alberto Martelli built graphs on which A* with an admissible but inconsistent heuristic needs a number of expansions exponential in N, the number of nodes. With a consistent heuristic, each node is expanded at most once, so at most N times. Later work by Felner and colleagues (2011) showed that this exponential worst case needs contrived graphs whose edge weights and heuristic values are themselves exponential in the size of the graph. In everyday problems the danger is much smaller, but the extra condition is real.

There is also a classic patch called **pathmax**, from László Mérő in 1984. It passes a node’s estimate on to its children so that f never falls along a path. It is useful, but Holte (2010) points out that it does not make a heuristic consistent. Closed nodes can still need a second look.

### Is A* the most efficient possible?

Rina Dechter and Judea Pearl answered this precisely in 1985. They compared A* with every algorithm that has the same heuristic information, starts from the start node, and is guaranteed to find a cheapest path whenever the heuristic is admissible. With a consistent heuristic, every such algorithm must expand every node that A* expands with f below the optimum. So A* is optimal up to how it breaks ties. With a heuristic that is admissible but not consistent, A* loses that crown, and no algorithm can claim it.

That is a statement about *which nodes* get expanded. It says nothing about running time or memory, which is exactly what the experiments test next.

## Testing the promise on 46 maps

Theory says which nodes A* must explore. To see what that means in practice, five algorithms were run on the same maps under identical conditions. Every path was checked. Each move had to be legal, its cost was recomputed independently, and every algorithm that claims optimality was cross-checked against the NetworkX library.

The setup was:

- **Machine:** Python 3.12.3 on Linux, one virtual CPU.
- **Timing:** each time is the median of 31 runs.
- **Read ratios, not absolutes:** the exact milliseconds belong to this machine.

### The small map first

On the 5 × 5 trap map, all four classic algorithms found the cost-8 path (Figure 9). Breadth-first search and Dijkstra expanded 15 nodes each, Greedy 14 and A* 13. All four took about 18 microseconds, so at this size the differences are noise.

![Four 5 by 5 trap-map panels for BFS, Dijkstra/UCS, Greedy and A*. All find the cost-8 path along the top row; BFS and Dijkstra expand 15 cells, Greedy 14 and A* 13. The final path is red, expanded cells light blue, frontier cells yellow, obstacles black and start and goal green.](a-search-the-mathematics-behind-intelligent-pathfinding/09-four-algorithms-trap-map.png "Figure 9: Four algorithms on the trap map, with the same moves, costs and tie rule. All four find a cost-8 path. Greedy’s success here is luck, as the next experiment shows.")

### The random maps

Next came 60 × 60 grids with 30% of cells walled off at random. The start was in the top-left corner and the goal in the bottom-right. Forty maps were generated for each movement rule. The 23 of each on which the start and goal were connected were kept. On 4-direction maps the heuristic was Manhattan distance. On 8-direction maps, with diagonals costing √2, it was octile distance. A* was also given the perfect heuristic: the true remaining cost, computed in advance by running Dijkstra backwards from the goal. Neither the random seed nor the generated map files was preserved, so these results record one run rather than a bit-for-bit reproducible benchmark.

![Two grouped bar charts for 46 random 60 by 60 maps: median nodes expanded on the left and median search time on the right, comparing breadth-first search, Dijkstra, Greedy, A* and A* with a perfect heuristic under 4-direction Manhattan and 8-direction octile movement. A* expands medians of 475 and 1,209 nodes against Dijkstra’s 2,448 and 2,447. The hatched time extension for A* with the perfect heuristic shows the 3.73 and 6.51 millisecond cost of computing that heuristic.](a-search-the-mathematics-behind-intelligent-pathfinding/10-random-maps-benchmark.png "Figure 10: Median nodes expanded (left) and median time (right) across the 23 maps of each kind. The hatched extension on “A* (perfect h)” is the time spent computing that perfect heuristic.")

| Algorithm | Cheapest path found (4-dir / 8-dir) | Worst result vs optimum (4-dir / 8-dir) | Peak frontier storage, 4-dir |
| --- | --- | --- | --- |
| Breadth-first search | 23/23 / 11/23 | 1.000 / 1.057 | 121 KiB |
| Dijkstra | 23/23 / 23/23 | 1.000 / 1.000 | 413 KiB |
| Greedy Best-First | 0/23 / 0/23 | 1.492 / 1.571 | 52 KiB |
| A* | 23/23 / 23/23 | 1.000 / 1.000 | 131 KiB |
| A* with perfect heuristic | 23/23 / 23/23 | 1.000 / 1.000 | 52 KiB |

Four results stand out:

- **A* saved most of the work, and always found the cheapest path.** It expanded a median of 475 nodes against Dijkstra’s 2,448 on 4-direction maps (19%), and 1,209 against 2,447 on 8-direction maps (49%).
- **The quality of the heuristic decided the saving.** From the start, Manhattan distance captured a median 98% of the true cost on these maps. Octile distance captured only 79%. With no corner-cutting allowed, walls force detours that octile distance cannot see.
- **Greedy was the fastest and never optimal.** It never once returned a cheapest path, and its worst path was 57% too long.
- **Breadth-first search counts moves, not cost.** On 8-direction maps it returned a more expensive path 12 times out of 23, because it treats a diagonal (cost √2) like a straight step.

### Fewer expansions do not always mean less time

The experiments caught this happening two ways.

First, **same work, different speed.** Breadth-first search expanded exactly as many nodes as Dijkstra, yet ran about 1.7 times faster on 4-direction maps (2.44 ms against 4.21 ms). A simple first-in-first-out queue is cheaper than a priority heap.

Second, **a perfect heuristic is not free.** A* with the true remaining cost expanded only about 105 to 121 nodes, almost exactly the path itself. Once the time to compute that heuristic is counted, it was slower than ordinary A* on 42 of the 46 maps.

### Choosing the wrong heuristic

A third experiment paired each grid heuristic with each movement rule, on 16 connected maps with 25% walls. The table shows how often A* returned a path that was too long, and how many nodes it expanded compared with Dijkstra.

| Movement | Heuristic | Safe? | Maps with a too-long path | Worst path vs optimum | A* nodes expanded as % of Dijkstra (median) |
| --- | --- | --- | --- | --- | --- |
| 4 directions | Manhattan (exact) | yes | 0 of 16 | 1.000 | 15.5% |
| 4 directions | Euclidean | yes | 0 of 16 | 1.000 | 85.4% |
| 4 directions | Chebyshev | yes | 0 of 16 | 1.000 | 85.9% |
| 4 directions | Octile | yes | 0 of 16 | 1.000 | 80.6% |
| 8 directions, diagonal √2 | Octile (exact) | yes | 0 of 16 | 1.000 | 41.6% |
| 8 directions, diagonal √2 | Euclidean | yes | 0 of 16 | 1.000 | 55.9% |
| 8 directions, diagonal √2 | Chebyshev | yes | 0 of 16 | 1.000 | 64.7% |
| 8 directions, diagonal 1 | Chebyshev (exact) | yes | 0 of 16 | 1.000 | 44.7% |
| 8 directions, diagonal √2 | Manhattan | no | 16 of 16 | 1.065 | 6.0% |
| 8 directions, diagonal 1 | Euclidean | no | 3 of 16 | 1.023 | 24.2% |
| 8 directions, diagonal 1 | Octile | no | 5 of 16 | 1.023 | 17.3% |

Every safe pairing found the cheapest path on every map. In each movement rule the best-matched heuristic did the least work. The unsafe pairings searched far less, but returned paths up to 6.5% too long. An unsafe heuristic does not always give a wrong answer, which is what makes it dangerous. Euclidean distance with cheap diagonals got it wrong on only 3 maps out of 16.

### Trading accuracy for speed on purpose

Weighted A* ranks nodes by g(n) + w·h(n), with a weight w ≥ 1. Ira Pohl introduced the idea in 1970. With an admissible heuristic, the path it returns costs at most w times the optimum:

$$C \;\le\; g^*(n) + w\,h(n) \;\le\; w\,\bigl(g^*(n) + h^*(n)\bigr) \;=\; w\,C^*$$

Here n is a node on a cheapest route that is still on the frontier, with its cost already exact, when the goal comes off. Such a node always exists if the implementation re-expands nodes. Without re-expansion, it still exists if h is consistent. That is the basis of the ARA* algorithm by Likhachev, Gordon and Thrun. With an inconsistent heuristic and no re-expansion, the bound can fail; Figure 8 already showed that even at w = 1.

The table below measures weighted A* on 16 60 × 60 maps. Movement is in 8 directions, diagonals cost √2, and the heuristic is octile distance.

| Weight w | Nodes expanded (median of 16 maps) | Median path vs optimum | Worst path vs optimum | Guaranteed limit |
| --- | --- | --- | --- | --- |
| 1.0 | 1,115 | 1.000 | 1.000 | 1.0 |
| 1.5 | 172 | 1.021 | 1.073 | 1.5 |
| 2.0 | 132 | 1.034 | 1.105 | 2.0 |
| 5.0 | 120 | 1.064 | 1.313 | 5.0 |

The real losses were far smaller than the guarantee allows. Most of the saving came from the first step. At w = 1.5, A* expanded about 85% fewer nodes for paths around 2% longer. Beyond w = 2, paths kept getting longer while the work barely fell (Figure 11).

![Three panels of weighted A* on one 60 by 60 random map with weights 1.0, 2.0 and 5.0. At weight 1.0 the expanded region covers much of the map, with 1,718 nodes expanded and cost 103.012. At weight 2.0 it narrows to a corridor along the path, with 123 nodes and cost 105.941. At weight 5.0 it is narrower still, with 121 nodes and cost 108.527.](a-search-the-mathematics-behind-intelligent-pathfinding/11-weighted-astar.png "Figure 11: Weighted A* on one 60 × 60 map with weights 1, 2 and 5. A larger weight squeezes the explored region into a narrow corridor along the path, at a small cost in path length.")

## From a room to London

Grids are good for teaching. Roads are where routing matters. To test A* on a real network, the OSMnx library (version 2.2.0) downloaded the drivable streets within 1.5 km of a point in the City of London from OpenStreetMap. The download point and date were not preserved. Because OSMnx fetches live OpenStreetMap data, the graph is a snapshot that cannot be rebuilt exactly.

### Turning streets into a graph

In OSMnx, intersections and dead ends become nodes. Road segments become directed edges. A one-way street becomes one edge, and a two-way street becomes two, one in each direction. Every edge stores its length in metres.

On a directed network, a route from A to B does not imply a route back. So only the largest **strongly connected** part of the graph was kept, in which every node can reach every other. That left 1,736 nodes and 3,667 edges.

### Two questions, two heuristics

The same graph can answer different questions, depending on what the edge cost measures.

- **Shortest distance.** Edge cost is length. The heuristic is the straight-line distance over the Earth’s surface, the great-circle distance, to the destination. It can never overestimate, because each edge’s length is itself a sum of great-circle segments, and no chain of segments is shorter than the direct distance between its ends. It was multiplied by 0.99 as a guard against rounding.
- **Fastest time.** Edge cost is travel time. The heuristic must still never overestimate, so it divides the remaining distance by the **fastest** speed anywhere on the map. Dividing by a typical speed would make the estimate too high on fast roads and break the guarantee.

Both heuristics were checked against the exact remaining cost at every node. Neither overestimated anywhere, and neither was inconsistent.

### The results

The route ran across the City, and four different solvers agreed exactly on its cost for each question.

| Question | Optimal cost | Dijkstra expanded | A* expanded | A* as % of Dijkstra | Heuristic at start vs true cost | Median time, Dijkstra → A* |
| --- | --- | --- | --- | --- | --- | --- |
| Shortest distance | 2,574.8 m | 1,325 | 324 | 24.5% | 74% | 6.27 → 2.85 ms |
| Fastest time | 288.0 s | 1,325 | 615 | 46.4% | 49% | 5.87 → 5.49 ms |

![Three maps of the City of London drive network with the same route in red and start and destination green. Blue dots mark expanded nodes: Dijkstra for shortest distance expands 1,325 nodes, A* for shortest distance 324, and A* for fastest time 615. Streets are grey and the Thames is the gap across the middle.](a-search-the-mathematics-behind-intelligent-pathfinding/12-london-shortest-routes.png "Figure 12: The same London trip solved three ways. Blue dots are the nodes expanded by Dijkstra (left), and by A* when minimising distance (middle) or time (right); grey lines are streets and the route is in red. The gap across the middle is the Thames. Map data © OpenStreetMap contributors.")

For distance, A* explored about a quarter of what Dijkstra did and ran more than twice as fast. For time, the saving almost vanished. The reason sits in the speed data.

- OSMnx uses each road’s posted speed limit and fills in missing ones with the average limit for that type of road. These are free-flow speeds, not live traffic.
- On this map, 3,444 of the 3,667 edges (94%) ended up at 32.2 km/h, which is 20 mph.
- The fastest edges, just 32 of them, were at 48.3 km/h (30 mph). The time heuristic has to divide by that top speed, so on a typical 20 mph street it estimates only about two-thirds of the real time. A handful of fast roads loosens the estimate everywhere. That is the price of keeping a time heuristic safe.

One more detail. On this map the shortest route and the fastest route turned out to be the same street sequence, because travel time was almost proportional to distance. That is a property of this area, not a general rule. In general, the shortest route need not be the fastest, safest or most accessible. A route planner can only optimise what its cost function measures.

### What real route planners do

Plain A* on a raw street graph is not how large-scale navigation works. Published systems wrap it, or replace it, with preprocessing:

- **OSRM**, an open-source router, offers contraction hierarchies and multi-level Dijkstra, and recommends the latter by default.
- **Valhalla** documents a bidirectional A* as its main route algorithm, run over a hierarchy of roads.
- **GraphHopper** supports contraction hierarchies, landmark-based A* (called ALT) and bidirectional A*.
- **Bing Maps:** the authors of Customizable Route Planning, a multi-level technique first published in 2011, describe it in their 2013 report as the core of Bing Maps routing.
- **Google Maps** has not said publicly which search algorithm it runs. The popular claim that it “uses A*” has no primary source. The closest evidence is a 2024 Google paper on learning route preferences. Its road graph treats road segments as nodes and turns as edges. It describes precomputing contraction hierarchies so online requests can use a fast graph search.

Two ideas recur in these systems. **Turn restrictions** (“no left turn here”) need a graph whose nodes are road segments and whose edges are allowed turns, as in Google’s paper. **Contraction hierarchies** (Geisberger and colleagues, 2008) add precomputed shortcut edges. A query then only climbs up a ranking of ever more important roads, from both ends at once. These techniques buy faster queries with preprocessing, and that preprocessing has to be redone or updated when traffic changes edge costs.

## Robots, games, warehouses and the internet

Every application below turns its problem into a graph first. Most of the engineering goes into that step.

### Robots

A robot’s map is usually an **occupancy grid**: cells marked free or blocked from sensor data. Because the robot has a body, the obstacles are first inflated by its radius plus a safety margin. The planner can then treat the robot as a point. That inflated grid is called the **configuration space**.

Robots usually split planning in two. A **global planner** finds a route across the map. A **local planner** turns it into motion that respects the robot’s dynamics and dodges moving obstacles. A chain of grid cells is not yet something a wheeled robot can drive.

- **ROS 2 Nav2**, a widely used robot navigation stack, offers a global planner that uses either Dijkstra or A*, and a family of planners that includes 2D A* and Hybrid A*.
- **Hybrid A\*** (Dolgov, Thrun, Montemerlo and Diebel, 2010) searches over continuous position and heading, so the paths it returns respect how a car can actually turn. It was validated in the 2007 DARPA Urban Challenge.
- **Mars rovers:** NASA’s Spirit and Opportunity rovers originally steered with a local planner that could get stuck behind clusters of rocks. In summer 2006, a version of the Field D* global planner from Carnegie Mellon was uploaded into their flight software to lead them around such obstacles. Field D* belongs to the D* family of algorithms for replanning, which we meet in the next section.

### Games

Game characters need paths every frame, inside a tight time budget. Games search grids, hand-placed waypoint graphs, or **navigation meshes**: the walkable floor split into polygons.

- **Recast and Detour** is an open-source library whose project page says it powers navigation in Unity, Unreal, Godot and O3DE. Recast builds the mesh by turning level geometry into voxels and removing what agents cannot walk on. Detour then finds a corridor of polygons from the start to the goal, using a best-first search with an open list.
- The **Moving AI Lab benchmarks** (Sturtevant, 2012) provide standard grid maps from commercial games such as *Dragon Age: Origins*, *StarCraft* and *Warcraft III*, so pathfinding methods can be compared fairly.
- Game developers often use **inadmissible heuristics on purpose**, as Amit Patel’s long-running A* guide notes. A slightly longer path found much faster is often the better trade in a game.

### Warehouses

A warehouse with dozens of robots is not one pathfinding problem. It is many problems that interfere. Single-agent A* plans each robot’s route perfectly and lets them crash into each other.

**Multi-agent pathfinding** adds time to the state. A robot plans in (x, y, t), and “wait here” becomes a legal move.

- **Cooperative A\*** and its windowed version (Silver, 2005) plan robots one at a time and reserve the cells each one will occupy.
- **Conflict-Based Search** (Sharon, Stern, Felner and Sturtevant, 2015) runs single-agent searches, finds where routes collide, and resolves each conflict in a higher-level search tree.
- Deciding which robot does which job is a separate problem on top.

### Why internet routing uses Dijkstra, not A*

The internet’s interior routing protocols are shortest-path algorithms too, but not A*. The OSPF standard (RFC 2328) has each router build a shortest-path tree with the Dijkstra algorithm. Integrated IS-IS (RFC 1195) is likewise based on Dijkstra’s algorithm. BGP, which connects separate networks, is a path-vector protocol driven by policy.

A plausible reason for the choice is that a router needs routes to **every** destination at once. That is exactly what Dijkstra produces. A* is built to focus on a single goal.

## What breaks A*, and what comes after

A* has four well-known weak points:

- **Memory.** It keeps every node it has discovered. In the worst case that grows exponentially with the depth of the solution. In the random-map experiment, Dijkstra’s frontier held about 413 KiB of entries against 131 KiB for A*. That is frontier storage only, not process memory. On large problems, memory, not time, is usually what runs out first.
- **Weak heuristics.** If h is close to zero, A* behaves like Dijkstra. Classic analyses by Pohl (1977) and Gaschnig (1979) found that an absolute error bounded by a constant keeps expansions linear in the solution depth on trees with a fixed branching factor and a single goal. Error proportional to distance makes the search exponential. Helmert and Röger (2008) showed that in several standard planning problems, A* must still expand exponentially many nodes even when the heuristic is off by only a small constant.
- **Changing worlds.** If a road closes or a robot sees a new obstacle, the old plan may be wrong. Re-running A* from scratch every time is wasteful.
- **Model errors.** A* is optimal in the graph it is given. If the graph is wrong, so is the “optimal” path.

Each weakness has produced its own family of algorithms (Figure 13).

![Timeline chart of A* and its relatives by publication year, grouped into foundations, saving memory, faster near-optimal search, replanning, grids and hierarchy, road networks, and robots and many agents. Entries run from Dijkstra 1959 and A* 1968 through weighted A* 1970, correction 1972, Dechter–Pearl 1985, IDA* 1985, SMA* 1992, RBFS 1993, D* 1994, D* Lite 2002, ARA* 2003, LPA* 2004, HPA* 2004, ALT 2005, Cooperative A* 2005, contraction hierarchies 2008, Hybrid A* 2010, Jump Point Search 2011, CRP 2011 and CBS 2015.](a-search-the-mathematics-behind-intelligent-pathfinding/13-astar-family-tree.png "Figure 13: A family tree of A* and its descendants, by year of publication.")

- **Saving memory.** **IDA\*** (Richard Korf, 1985) runs a series of depth-first searches, each cut off at an f threshold. Each new threshold is the smallest f that broke the last one. It needs memory proportional only to the solution depth, but it repeats work. **RBFS** (Korf, 1993) does best-first search in the same small space. **SMA\*** (Stuart Russell, 1992) uses all the memory it is given and forgets the least promising nodes when it runs out. It still finds the cheapest path if the optimal solution fits within its memory.
- **Accepting slightly worse paths.** **Weighted A\*** trades a bounded loss for much less search, as the experiment above showed. **ARA\*** (Likhachev, Gordon and Thrun, 2003) starts with a high weight to find a path quickly, then lowers the weight and improves the path while reusing earlier work.
- **Exploiting grid structure.** **Jump Point Search** (Daniel Harabor and Alban Grastien, 2011) works on uniform-cost grids where each cell has at most 8 neighbours. Many paths there are symmetric, so JPS skips over long runs of cells and only stops at “jump points” where something changes. Its authors describe it as “fast, optimal and requires no memory overhead”, and it needs no preprocessing. It is not a general replacement for A*: those symmetries do not exist on weighted terrain or arbitrary graphs.
- **Thinking in levels.** **HPA\*** (Adi Botea, Martin Müller and Jonathan Schaeffer, 2004) splits a large map into clusters. It precomputes the costs between their entrances, searches that small abstract graph, and then refines the path locally. The paths it returns are near-optimal rather than guaranteed optimal.
- **Replanning.** **D\*** (Anthony Stentz, 1994) was built for robots exploring partly known terrain. Lifelong Planning A* (Sven Koenig, Maxim Likhachev and David Furcy, 2004) and D* Lite (Koenig and Likhachev, 2002) keep the previous search and repair only the parts a change affects. The D* Lite paper describes it as implementing “the same behavior as Stentz’ Focussed Dynamic A* but is algorithmically different”.
- **Searching from both ends.** Bidirectional search grows one frontier from the start and one from the goal. The classic bug is to stop when the two frontiers first meet, which can return a longer path. Holte lists it among common misconceptions. A correct rule keeps the cost μ of the best complete path found so far. Bidirectional Dijkstra can stop once the smallest costs in the two queues add up to at least μ. Bidirectional A* can stop once μ is no larger than the smallest f on at least one of the two frontiers ([Holte et al., 2017](https://doi.org/10.1016/j.artint.2017.05.004)).
- **Precomputing for road networks.** **ALT** (Andrew Goldberg and Chris Harrelson, 2005) precomputes distances to a few “landmark” nodes. It then uses the triangle inequality to turn them into a lower bound based on real network distances, rather than straight lines. **Contraction hierarchies** (2008) and **Customizable Route Planning** (2011) are the preprocessing methods behind the routers mentioned earlier.

The experiments added one more lesson to this list. Making A* expand fewer nodes is only a net gain if the heuristic, the data structures and any preprocessing are cheap enough to pay for it.

## Conclusion: a receipt and an honest guess

A* turns one idea into a precise rule. Combine what you know, the cost already paid, with a disciplined estimate of what you don’t, the cost still to go. Then you can ignore large parts of a problem without ever missing the best answer.

That guarantee comes with conditions. The estimate must never be too high. The goal test must wait until the goal leaves the frontier. And either the estimate must be consistent, or the search must be willing to look at a node twice. Break any of them and A* can quietly return the wrong path. Even its inventors briefly claimed more than their proof delivered.

The experiments added a practical lesson that the theory does not mention. A better consistent heuristic means fewer nodes explored. But a faster search only follows when the heuristic, the data structures and any preprocessing are cheap too. On a real road network, the estimate that was safe for travel time was so cautious that A* saved almost nothing over Dijkstra.

That is why A* is rarely used alone at scale. Route planners add hierarchies and precomputation. Robots add kinematics and replanning. Warehouses add coordination between many agents. But the principle underneath all of them is the one that let Shakey cross a room in the 1960s: rank every option by cost so far plus an honest estimate of cost to go.

A* is neither obsolete nor a universal answer to navigation. It remains the clearest demonstration of how to search intelligently when you cannot see the future, and of how much depends on the map you give it.

## References

**Code and data.** The experiments used Python 3.12.3, NetworkX 3.7 and OSMnx 2.2.0. The worked-example code is included above. The benchmark scripts (`astar_lab.py`, `osm_case.py`) and raw results are not included in this version. Map data © OpenStreetMap contributors, available under the Open Database Licence.

### History and theory

- Hart, P. E., Nilsson, N. J., Raphael, B. (1968). A Formal Basis for the Heuristic Determination of Minimum Cost Paths. *IEEE Transactions on Systems Science and* *Cybernetics* 4(2), 100–107.
- Hart, P. E., Nilsson, N. J., Raphael, B. (1972). Correction to “A Formal Basis for the Heuristic Determination of Minimum Cost Paths”. *SIGART Newsletter* 37, 28–29.
- Davis, J. W., Hachtel, J. (2020). A* Search: What’s in a Name? *Communications of the* *ACM* 63(1), 36–37.
- Kuipers, B., Feigenbaum, E. A., Hart, P. E., Nilsson, N. J. (2017). Shakey: From Conception to History. *AI Magazine* 38(1), 88–103.
- Nilsson, N. J. (2009). The Quest for Artificial Intelligence. Cambridge University Press.
- Dijkstra, E. W. (1959). A Note on Two Problems in Connexion with Graphs. *Numerische* *Mathematik* 1, 269–271.
- Dechter, R., Pearl, J. (1985). Generalized Best-First Search Strategies and the Optimality of A*. Journal of the ACM 32(3), 505–536.
- Martelli, A. (1977). On the Complexity of Admissible Search Algorithms. *Artificial* *Intelligence* 8(1), 1–13.
- Mérő, L. (1984). A Heuristic Search Algorithm with Modifiable Estimate. *Artificial* *Intelligence* 23(1), 13–27.
- Holte, R. C. (2010). Common Misconceptions Concerning Heuristic Search. Symposium on Combinatorial Search, 46–51.
- Holte, R. C., Felner, A., Sharon, G., Sturtevant, N. R., Chen, J. (2017). [MM: A bidirectional search algorithm that is guaranteed to meet in the middle](https://doi.org/10.1016/j.artint.2017.05.004). *Artificial Intelligence* 252, 232–266.
- Felner, A., Zahavi, U., Holte, R., Schaeffer, J., Sturtevant, N., Zhang, Z. (2011). Inconsistent Heuristics in Theory and Practice. *Artificial Intelligence* 175(9–10), 1570–1603.
- Pohl, I. (1970). Heuristic Search Viewed as Path Finding in a Graph. *Artificial Intelligence* 1(3–4), 193–204.
- Pohl, I. (1977). Practical and Theoretical Considerations in Heuristic Search Algorithms. *Machine Intelligence 8*, 55–72.
- Gaschnig, J. (1979). Performance Measurement and Analysis of Certain Search Algorithms. PhD thesis, Carnegie Mellon University.
- Helmert, M., Röger, G. (2008). How Good is Almost Perfect? AAAI 2008, 944–949.
- Russell, S., Norvig, P. (2020). *Artificial Intelligence: A Modern Approach*, 4th edition, chapter 3. Pearson.

### Variants

- Korf, R. E. (1985). Depth-First Iterative-Deepening: An Optimal Admissible Tree Search. *Artificial Intelligence* 27(1), 97–109.
- Korf, R. E. (1993). Linear-Space Best-First Search. *Artificial Intelligence* 62(1), 41–78.
- Russell, S. (1992). Efficient Memory-Bounded Search Methods. ECAI 1992, 1–5.
- Likhachev, M., Gordon, G., Thrun, S. (2003). ARA*: Anytime A* with Provable Bounds on Sub-Optimality. NIPS 16, 767–774.
- Harabor, D., Grastien, A. (2011). Online Graph Pruning for Pathfinding on Grid Maps. AAAI 2011, 1114–1119.
- Botea, A., Müller, M., Schaeffer, J. (2004). Near Optimal Hierarchical Path-Finding. *Journal of Game Development* 1(1), 7–28.
- Stentz, A. (1994). Optimal and Efficient Path Planning for Partially-Known Environments. ICRA 1994, 3310–3317.
- Koenig, S., Likhachev, M. (2002). D* Lite. AAAI 2002, 476–483.
- Koenig, S., Likhachev, M., Furcy, D. (2004). Lifelong Planning A*. *Artificial Intelligence* 155(1–2), 93–146.
- Goldberg, A. V., Harrelson, C. (2005). Computing the Shortest Path: A* Search Meets Graph Theory. SODA 2005, 156–165.

### Road networks

- Geisberger, R., Sanders, P., Schultes, D., Delling, D. (2008). Contraction Hierarchies: Faster and Simpler Hierarchical Routing in Road Networks. WEA 2008, LNCS 5038, 319–333.
- Delling, D., Goldberg, A. V., Pajor, T., Werneck, R. F. (2011). Customizable Route Planning. SEA 2011, LNCS 6630, 376–387.
- Delling, D., Goldberg, A. V., Pajor, T., Werneck, R. F. (2013). [Customizable Route Planning in Road Networks](https://microsoft.com/en-us/research/wp-content/uploads/2013/01/crp_web_130724.pdf). Microsoft Research technical report.
- Barnes, M., Abueg, M., Lange, O. F., Deeds, M., Trader, J., Molitor, D., Wulfmeier, M., O’Banion, S. (2024). Massively Scalable Inverse Reinforcement Learning in Google Maps. ICLR 2024.
- Boeing, G. (2025). Modeling and Analyzing Urban Networks and Amenities with OSMnx. *Geographical Analysis* 57(4), 567–577.
- OSRM, Valhalla path algorithm and GraphHopper documentation, accessed December 2026.

### Robots, games, warehouses and networks

- Dolgov, D., Thrun, S., Montemerlo, M., Diebel, J. (2010). Path Planning for Autonomous Vehicles in Unknown Semi-structured Environments. *International Journal of Robotics* *Research* 29(5), 485–501.
- Carsten, J., Rankin, A., Ferguson, D., Stentz, A. (2007). Global Path Planning on Board the Mars Exploration Rovers. IEEE Aerospace Conference, 1–11.
- ROS 2 Nav2 planner documentation, accessed December 2026.
- Recast Navigation, accessed December 2026.
- Sturtevant, N. R. (2012). Benchmarks for Grid-Based Pathfinding. *IEEE Transactions on* *Computational Intelligence and AI in Games* 4(2), 144–148.
- Patel, A. Introduction to the A* Algorithm. Red Blob Games, 2014, revised 2023.
- Silver, D. (2005). Cooperative Pathfinding. AIIDE 2005, 117–122.
- Sharon, G., Stern, R., Felner, A., Sturtevant, N. R. (2015). Conflict-Based Search for Optimal Multi-Agent Pathfinding. *Artificial Intelligence* 219, 40–66.
- Moy, J. (1998). OSPF Version 2. RFC 2328.
- Callon, R. (1990). Use of OSI IS-IS for Routing in TCP/IP and Dual Environments. RFC 1195.
