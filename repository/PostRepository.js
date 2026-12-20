"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostRepository = void 0;
const MarkdownTool_1 = require("../internal_scripts/MarkdownTool");
const convinienceHelper_1 = require("../internal_scripts/convinienceHelper");
var PostRepository;
(function (PostRepository) {
    let markdownTool = new MarkdownTool_1.MarkdownTool();
    const matter = require("gray-matter");
    const fs = require("fs");
    const path = require("path");
    let readCache = {};
    setInterval(() => {
        if (Object.keys(readCache).length > 0)
            console.log("Clearing readCache");
        readCache = {};
    }, 3000).unref();
    async function getBySlug(slug) {
        let posts = await getAllPosts(true);
        for (const post of posts) {
            if (post.data.slug === slug) {
                return post;
            }
        }
        return null;
    }
    PostRepository.getBySlug = getBySlug;
    async function getAllPosts(sortByDate) {
        var _a, _b;
        let dir = (_a = readCache['allPostsInDir']) !== null && _a !== void 0 ? _a : fs.readdirSync(path.resolve(__dirname, "../views/posts/"));
        readCache['allPostsInDir'] = dir;
        let results = (_b = readCache['allPostsStructures']) !== null && _b !== void 0 ? _b : [];
        if (results.length === 0) {
            for (const filePath of dir) {
                if (filePath.endsWith(".md")) {
                    let postEntry = await getPostFileContentStructure(filePath);
                    if (postEntry && postEntry.data.published !== false)
                        results.push(postEntry);
                }
            }
        }
        readCache['allPostsStructures'] = results;
        if (sortByDate === true) {
            results = results.sort(function (a, b) {
                let dateA = (0, convinienceHelper_1.dateParse)(a.data.date, "DD MMMM YYYY", true);
                let dateB = (0, convinienceHelper_1.dateParse)(b.data.date, "DD MMMM YYYY", true);
                return dateB.getTime() - dateA.getTime();
            });
        }
        return results;
    }
    PostRepository.getAllPosts = getAllPosts;
    async function getRecentPosts(count = 3) {
        return (await getAllPosts(true)).slice(0, count);
    }
    PostRepository.getRecentPosts = getRecentPosts;
    async function getAllFilteredPosts(filterFunction, sortByDate = false) {
        let posts = await getAllPosts(sortByDate);
        return posts.filter(filterFunction);
    }
    PostRepository.getAllFilteredPosts = getAllFilteredPosts;
    async function getPostFileContentStructure(fileName) {
        if (readCache[`post_content_structure_${fileName}`]) {
            return readCache[`post_content_structure_${fileName}`];
        }
        let filePath = path.resolve(__dirname, "../views/posts/", fileName);
        if (fs.existsSync(filePath)) {
            let content = fs.readFileSync(filePath, { encoding: "utf8" });
            let structure = matter(content);
            let transformedContent = markdownTool.transform(structure.content);
            structure = Object.assign(structure, {
                rawContent: structure.content,
                content: transformedContent
            });
            let rawTitle = structure.data.title;
            let cleanedTitle = rawTitle === null || rawTitle === void 0 ? void 0 : rawTitle.replace(/<[^>]+>/gm, '').replace(/([\r\n]+ +)+/gm, '');
            structure.data = Object.assign(structure.data, {
                readTime: (0, convinienceHelper_1.getReadTime)(transformedContent.replace(/<[^>]+>/gm, ' '), {
                    secondPlural: "sec",
                    secondSingular: "sec",
                    minutePlural: "min",
                    minuteSingular: "min"
                }),
                titleText: cleanedTitle,
                title: rawTitle
            });
            readCache[`post_content_structure_${fileName}`] = structure;
            if (structure && structure.data.published !== false)
                return structure;
            else
                return null;
        }
        return null;
    }
    PostRepository.getPostFileContentStructure = getPostFileContentStructure;
})(PostRepository || (exports.PostRepository = PostRepository = {}));
//# sourceMappingURL=PostRepository.js.map