function loadCheckboxState() {
    let option_list = document.getElementsByClassName("option");

    chrome.storage.sync.get("languages", function(result) {
        if (result.languages) {
            let dict = result.languages;
            for (let i = 0; i < option_list.length; i++) {
                option_list[i].checked = option_list[i].id in dict;
            }
        } else {
            chrome.storage.sync.set({"languages": {}});
        }
    });
}

function saveCheckboxState(event) {
    let ele = event.target;
    let id = ele.id;

    chrome.storage.sync.get("languages", function(result) {
        let dict = result.languages ? { ...result.languages } : {};
        if (ele.checked) {
            dict[id] = ele.name;
        } else {
            delete dict[id];
        }

        chrome.storage.sync.set({"languages": dict});
    });
}


let option_list = document.getElementsByClassName("option");
for (let i = 0; i < option_list.length; i++) {
    let option = option_list[i];
    option.addEventListener("change", saveCheckboxState);
}
window.onload = loadCheckboxState;
